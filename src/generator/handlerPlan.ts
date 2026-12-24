import type { ParameterV1, RouteV1 } from '../generated/composition/types.js';

/** 欄の区切り。none は前に欄が無い、always は前に必ず欄がある、written は前に書いた欄があるかで決まる。 */
type Comma = 'none' | 'always' | 'written';

export interface Member {
  /** JSON の欄名 */
  name: string;
  /** 欄名の JSON の字（例 `"id":`） */
  key: string;
  comma: Comma;
  /** 言語の欄名。TypeScript・Python・PHP は JSON の欄名と同じ */
  field: string;
  type: TypeRef;
  optional: boolean;
  nullable: boolean;
  /** Go・Rust で、省略と null の両方を許す欄。欄の型は leaf の Nullable（欠け・null・値） */
  presence?: boolean;
}

/** 型名は ssot の生成結果。引数の欠落と明示的な null は別々に表す。 */
export interface TypeRef {
  name: string;
  /** 型の無い値。言語の JSON 化で書く */
  json: boolean;
  /** 書き出しに使う値の種類。json の時は持たない */
  kind?: 'string' | 'integer' | 'number' | 'boolean' | 'object' | 'array';
  module?: string;
  decoder?: string;
  members?: Member[];
  /** 全部の欄が省略できる object。書き出しで「最初の欄か」を持つ */
  firstFlag?: boolean;
  rest?: string;
  optionalRest?: boolean;
  /** 契約が additionalProperties を宣言した object。応答で rest の欄を書く */
  restDeclared?: boolean;
  /** rest の欄の値の型（TypeScript・Python・PHP の書き出しで使う） */
  restType?: TypeRef;
  /** 利用者が書く型の名前（component の名前など）。Go・Rust・TypeScript は別名で、Python は取り込みの名前で公開する */
  public?: string;
  /** public を別名にした時の、別名の先の型（ssot の型の名前） */
  internal?: string;
  /** 値に null を許す（object の欄では Member.nullable を使う） */
  nullable?: boolean;
  element?: TypeRef;
  inner?: TypeRef;
  wire?: boolean;
}

export interface Field {
  parameter: ParameterV1;
  type: TypeRef;
  optional: boolean;
  nullable: boolean;
}

type ResponseBody =
  | { kind: 'none' }
  /** contentType は送る Content-Type の字。5 言語で同じにする */
  | { kind: 'json'; mediaType: string; contentType: string; type: TypeRef }
  /** stream・JSON 以外の宣言。中身は枠組みの Response。mediaType は宣言が 1 つの時だけ持つ */
  | { kind: 'raw'; stream: boolean; mediaType?: string };

export interface ResponseVariant {
  /** responses の key: '200'・'2XX'・'default' */
  key: string;
  /** 型名の接尾辞: '200'・'2XX'・'Default' */
  suffix: string;
  /** 固定の status。範囲と default では無い（Service が status を入れる） */
  status?: number;
  range?: { min: number; max: number; except: number[] };
  body: ResponseBody;
}

export interface OperationResponses {
  /** value は宣言が 1 つ、union は宣言が 2 つ以上 */
  form: 'value' | 'union';
  variants: ResponseVariant[];
}

export interface HandlerPlan {
  /**
   * name は操作の名前（Service のメソッドと型の名前の元。Service をまたいで重なる時だけ Service の名前を前に付ける）。
   * hooks は、この操作に掛かる前処理ごとの引数の型の名前（<操作の名前><前処理の名前>Hook）。
   */
  operations: { route: RouteV1; parameters: Field[]; body?: TypeRef; responses: OperationResponses; name: string;
    hooks: { key: string; name: string }[] }[];
  /** typeName は前処理の名前（pascal。重なりは生成エラー） */
  hooks: { key: string; name: string; typeName: string; parameters: Field[]; provides?: TypeRef }[];
  /** 利用者の名前（TypeRef.public）を持つ型。Go と Rust は別名を宣言する */
  types: TypeRef[];
}

/** 言語の欄名と型だけを持つ欄。省略・null・区切りは handlerTypes の structure が shape から入れる。 */
export function member(name: string, field: string, type: TypeRef): Member {
  return { name, field, type, key: '', comma: 'none', optional: false, nullable: false };
}

/**
 * Go と Rust で、省略と null の両方を許す欄の値の schema（shape が付けた位置）。
 * 型の宣言では欄の型を Nullable にし、JSON を読む所と書く所だけがこの印を見る。
 */
export const presenceShapes = new WeakSet<object>();

/** 入れ子の位置の component を名指す注記（ssot-contracts の x-ssot-type）。名指した契約の型を、その名前で使う。 */
export const TYPE_REFERENCE = 'x-ssot-type';

/** shape が置いた x-ssot-type の位置と、名指した component の形と名前。 */
export const references = new WeakMap<object, { schema: Record<string, unknown>; name: string }>();

/** null を許す component の位置（x-ssot-type と null の anyOf）の、中の x-ssot-type。 */
export function nullableReference(schema: Record<string, unknown>): Record<string, unknown> | undefined {
  const branches = schema.anyOf;
  if (!Array.isArray(branches) || branches.length !== 2) return undefined;
  const reference = branches.find(b => typeof b?.[TYPE_REFERENCE] === 'string');
  return reference && branches.some(b => b?.type === 'null') ? reference : undefined;
}

/** component の位置なら、名指した component の形と名前（null を許すかを添えて）。 */
export function dereference(schema: Record<string, unknown>) {
  const reference = typeof schema[TYPE_REFERENCE] === 'string' ? schema : nullableReference(schema);
  const found = reference && references.get(reference);
  return found ? { ...found, nullable: reference !== schema } : undefined;
}
