import type { ParameterV1, RouteV1 } from '../generated/composition/types.js';

/** 型名は ssot の生成結果。引数の欠落と明示的な null は別々に表す。 */
export interface TypeRef {
  name: string;
  json: boolean;
  module?: string;
  decoder?: string;
  members?: {
    name: string;
    field: string;
    type: TypeRef;
    optional: boolean;
    nullable: boolean;
  }[];
  rest?: string;
}

export interface Field {
  parameter: ParameterV1;
  int64Bounded: boolean;
  type: TypeRef;
  optional: boolean;
  nullable: boolean;
}

export interface HandlerPlan {
  operations: { route: RouteV1; parameters: Field[]; body?: TypeRef }[];
  hooks: { key: string; name: string; parameters: Field[]; provides?: TypeRef }[];
}
