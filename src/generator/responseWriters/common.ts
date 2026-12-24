import type { Member, TypeRef } from '../handlerPlan.js';

// @implements FR-124
// 応答の本文を、plan の欄の並び・欄名の字・区切りだけから書く。値の検査は足さない。
// TypeScript・Go・Rust は JSON の字を直に書き、Python・PHP は宣言した欄だけを写して言語の JSON 化に渡す。
// 言語ごとの書き出しは、このフォルダの言語の名前のファイルに置く（1 つのファイルを書くのは 1 人）。

export type Writer = { declarations(): string[]; value(type: TypeRef, value: string, nullable?: boolean): string };

/** 型ごとに 1 つの関数を作る。同じ TypeRef は同じ関数を使う。 */
export function registry(prefix: string) {
  const names = new Map<TypeRef, string>();
  const declarations: string[] = [];
  return {
    declarations,
    name(type: TypeRef, render: (name: string) => string) {
      let name = names.get(type);
      if (!name) {
        name = prefix + names.size;
        names.set(type, name);
        declarations.push('');
        const index = declarations.length - 1;
        declarations[index] = render(name);
      }
      return name;
    },
  };
}

export const separator = (m: Member, comma: string, flag: string) =>
  m.comma === 'none' ? '' : m.comma === 'always' ? comma : flag;


/** Python と PHP: 宣言した欄だけを写す要るか。スカラーとその一覧はそのまま渡す。 */
export function needsCopy(type: TypeRef): boolean {
  return !type.json && (type.kind === 'object' ? !!type.members || !!type.restDeclared : type.kind === 'array' && needsCopy(type.element!));
}

