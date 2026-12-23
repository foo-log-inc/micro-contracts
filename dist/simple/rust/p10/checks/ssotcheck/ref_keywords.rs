// scripts/embed.mjs で生成。直接編集しない。
pub(super) const DEFINITIONS: &[&str] = &["$defs","definitions"];
pub(super) const DATA: &[&str] = &["enum","const","default","examples"];
pub(super) const MAPS: &[&str] = &["properties","patternProperties","dependentSchemas","$defs","definitions"];
pub(super) const PARTS: &[&str] = &["properties","patternProperties","additionalProperties","propertyNames","unevaluatedProperties","items","prefixItems","additionalItems","unevaluatedItems","contains"];
pub(super) const ANNOTATIONS: &[&str] = &["$schema","$comment","title","description","default","examples","deprecated","readOnly","writeOnly","x-ssot-violation","x-ssot-type"];

pub(super) fn needs_ref_scope(a: &super::Object, b: &super::Object) -> bool {
    (a.has("additionalProperties") && (b.has("properties") || b.has("patternProperties"))) || (a.has("items") && (b.has("prefixItems"))) || (a.has("contains") && (b.has("minContains") || b.has("maxContains"))) || (a.has("if") && (b.has("then") || b.has("else"))) || (a.has("unevaluatedProperties") && (b.has("properties") || b.has("patternProperties") || b.has("additionalProperties") || b.has("dependentSchemas") || b.has("allOf") || b.has("anyOf") || b.has("oneOf") || b.has("if"))) || (a.has("unevaluatedItems") && (b.has("items") || b.has("prefixItems") || b.has("contains") || b.has("allOf") || b.has("anyOf") || b.has("oneOf") || b.has("if"))) || (b.has("additionalProperties") && (a.has("properties") || a.has("patternProperties"))) || (b.has("items") && (a.has("prefixItems"))) || (b.has("contains") && (a.has("minContains") || a.has("maxContains"))) || (b.has("if") && (a.has("then") || a.has("else")))
}
