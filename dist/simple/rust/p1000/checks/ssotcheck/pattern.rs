// The one place that reads a regular expression that a Schema or the data carries: the `pattern` and the names of `patternProperties` of a Schema, the format
// `regex` and the patterns of the Leaves `matches` and `anyMatches`. A pattern is ECMAScript in unicode mode; it is read by the regular expression dialect of
// behavior-contracts (docs/native.md, "4. 正規表現"; regex_dialect.rs, which `bc generate --regex-dialect-out` writes): `canonicalize_regex_source` rewrites it
// into the canonical form, which the engines of every language match alike, or rejects it with the reason of the TypeScript RegexDialectError, and the canonical
// form is matched by the crate regex. The TypeScript implementation reads the patterns of a Schema with the same canonicalization (schemaPatterns of
// src/schema-patterns.ts and Std.schemaProblems), so a pattern outside the dialect is an error here.

use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};

use super::regex_dialect::{canonicalize_regex_source, compile_canonical_regex};
use super::value::{Js, JsError, Value};

/// The matcher of the regular expression `source` (anywhere in the value, as `RegExp.prototype.test`), or the exception whose message is the reason of
/// RegexDialectError when it is outside the dialect.
pub(crate) fn ecma_pattern(source: &str) -> Js<::regex::Regex> {
    static PATTERNS: OnceLock<Mutex<HashMap<String, Result<::regex::Regex, String>>>> =
        OnceLock::new();
    let patterns = PATTERNS.get_or_init(|| Mutex::new(HashMap::new()));
    let mut cache = patterns
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner());
    let compiled = cache.entry(source.to_string()).or_insert_with(|| {
        let canonical = canonicalize_regex_source(source, "u").map_err(|e| e.message)?;
        compile_canonical_regex(&canonical).map_err(|e| e.to_string())
    });
    match compiled {
        Ok(re) => Ok(re.clone()),
        Err(reason) => Err(JsError::new(reason.clone())),
    }
}

/// The keywords whose value is data (DATA_KEYWORDS of src/schema-keywords.ts) and whose members are Schemas (SCHEMA_MAPS).
const DATA_KEYWORDS: [&str; 4] = ["enum", "const", "default", "examples"];
const SCHEMA_MAPS: [&str; 5] = [
    "properties",
    "patternProperties",
    "dependentSchemas",
    "$defs",
    "definitions",
];

/// The exception of the first regular expression of the Schema `node` outside the dialect, in the order of the document (schemaPatterns of
/// src/schema-patterns.ts): the value of each `pattern` that is a string and each name of each `patternProperties` (before the Schema of that name). The
/// members of a keyword of SCHEMA_MAPS are Schemas, whose names are data except the names of `patternProperties`; the value of a keyword of DATA_KEYWORDS is
/// data; the value of any other keyword is walked.
pub(crate) fn check_schema_patterns(node: &Value) -> Js<()> {
    match node {
        Value::Array(items) => items.iter().try_for_each(check_schema_patterns),
        Value::Object(o) => {
            for (keyword, value) in o.iter() {
                match value {
                    Value::String(text) if keyword == "pattern" => {
                        ecma_pattern(text)?;
                    }
                    _ if DATA_KEYWORDS.contains(&keyword) => {}
                    Value::Object(members) if SCHEMA_MAPS.contains(&keyword) => {
                        for (name, schema) in members.iter() {
                            if keyword == "patternProperties" {
                                ecma_pattern(name)?;
                            }
                            check_schema_patterns(schema)?;
                        }
                    }
                    _ => check_schema_patterns(value)?,
                }
            }
            Ok(())
        }
        _ => Ok(()),
    }
}
