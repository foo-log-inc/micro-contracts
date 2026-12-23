// 設定の構造は contracts/config、継承と名前の置換は contracts/composition/bindings.mjs が宣言する。
// ここは宣言へ読み込み済みの値を渡すだけで、ファイルの探索・読み込み・パスの解決はしない。
import type { CheckViolation } from 'ssot-contracts/check';
import { composeDocuments, type CompositionSource } from '../generated/composition/bindings.js';
import { validate as validateConfig } from '../generated/composition/micro.config@1.0.0.js';
import { validate as validateGuardrails } from '../generated/composition/micro.guardrails@1.0.0.js';

/** bindings.mjs の binding の宣言の順。 */
const MODULE = 2, OUTPUT = 3, NAME = 4, GUARDRAILS = 5;

type Members = Record<string, unknown>;

// 合成の文書は YAML の値なので、値が undefined の member は持たないものとする。
function stated(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).flatMap(([key, member]) =>
    member === undefined ? [] : [[key, stated(member)]]));
}

/** `sources` の値を宣言に従って `resolved.<name>` に合成し、その要素を返す。 */
function compose(binding: number, name: string, sources: Members, resolved: Members = {}): Members {
  // 親の参照（extends・$ref）を宣言していないので、合成はファイルを読まない。
  const result = composeDocuments([binding], 'config', [{ ...sources, resolved: { [name]: resolved } }],
    {} as CompositionSource);
  if ('errors' in result) throw new Error(result.errors[0].message);
  return (result.documents[0].value.resolved as Record<string, Members>)[name];
}

/** モジュールの節が defaults の節を置き換える。`module` と `defaults` は同じ形。 */
export function inheritModule(name: string, module: Members, defaults: Members): Members {
  return compose(MODULE, name, { module: stated(module), defaults: stated(defaults) });
}

// config はテンプレートが定める自由な値なので、合成の文書に含めない（日付などの値と `$` のキーを保つ）。
export function inheritOutput(name: string, module: object | undefined, defaults: object | undefined): Members {
  const settings = (output: object | undefined) => stated({ ...output, config: undefined });
  return compose(OUTPUT, name, { module: settings(module), defaults: settings(defaults) });
}

/** `{module}`・`{Module}`・`{MODULE}` をモジュールの名前に置き換える。 */
export function substituteName(template: string, name: string): string {
  return compose(NAME, name, {}, { value: template }).value as string;
}

/** 設定に値の無い節を defaults の節で補う。 */
export function inheritGuardrails(config: Members, defaults: Members): Members {
  return compose(GUARDRAILS, 'sections', { config: stated(config), defaults });
}

/** Contract がキーを宣言する最も深い段（`modules.<name>.outputs.<id>.<key>`）。 */
const KEY_DEPTH = 5;

// 設定の構造の Contract が判定するのは、キーと入れ物の形だけである。値をそのまま渡すと、JSON で表せない値
// （YAML の日付など）が 1 つあるだけで、生成した検査は構造を判定しない。
function shapeOf(value: unknown, depth = 0): unknown {
  if (Array.isArray(value)) return [];
  if (typeof value !== 'object' || value === null || depth === KEY_DEPTH) return null;
  return Object.fromEntries(Object.entries(value).map(([key, member]) => [key, shapeOf(member, depth + 1)]));
}

/** 設定に定義の無いキーの位置（JSON Pointer の token の列）を、文書に書いた順で返す。 */
export function unknownConfigKeys(config: unknown): string[][] {
  const written = (tokens: string[]) => {
    let node = config as Members;
    return tokens.map(token => {
      const index = Object.keys(node).indexOf(token);
      node = node[token] as Members;
      return index;
    });
  };
  return (validateConfig(shapeOf(config)) as CheckViolation[])
    .filter(violation => violation.kind === 'schema' && violation.keyword === 'false')
    .map(violation => violation.path!.slice(1).split('/').map(token => token.replaceAll('~1', '/').replaceAll('~0', '~')))
    .map(tokens => ({ tokens, at: written(tokens) }))
    .sort((a, b) => {
      const differs = a.at.findIndex((index, depth) => index !== b.at[depth]);
      return a.at[differs] - b.at[differs];
    })
    .map(({ tokens }) => tokens);
}

export function isGuardrailsDocument(config: unknown): boolean {
  return validateGuardrails(shapeOf(config)).length === 0;
}
