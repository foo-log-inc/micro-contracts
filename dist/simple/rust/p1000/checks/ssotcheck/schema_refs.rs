use super::leaves::{canonical_equal, schema_members};
use super::pointer::{pointer_of, pointer_tokens, value_at};
use super::ref_keywords::*;
use super::{Object, Value};
use std::collections::{HashMap, HashSet, VecDeque};
use std::rc::Rc;
use std::sync::Arc;

#[derive(Debug)]
pub struct SchemaRefError {
    pub code: &'static str,
    pub message: String,
    pub path: String,
}

type ResultValue = Result<Value, SchemaRefError>;
#[derive(Clone)]
struct Document {
    file: String,
    root: Rc<Value>,
}
struct Definition {
    key: String,
    doc: Document,
    value: Value,
    fragment: String,
}
struct Run<'a> {
    resolve: &'a dyn Fn(&str, &str) -> Option<String>,
    read: &'a mut dyn FnMut(&str) -> Result<Value, String>,
    docs: HashMap<String, Document>,
    stack: Vec<String>,
    active: HashMap<String, usize>,
    names: HashMap<String, String>,
    used: HashSet<String>,
    pending: VecDeque<Definition>,
}

/// 呼出側が基点からパスを解決し、解析済み先頭文書を返す。
pub fn resolve_schema_refs(
    schema: &Value,
    file: &str,
    resolve: impl Fn(&str, &str) -> Option<String>,
    mut read: impl FnMut(&str) -> Result<Value, String>,
) -> ResultValue {
    let doc = Document {
        file: resolve(".", file).unwrap_or_else(|| file.to_owned()),
        root: Rc::new(schema.clone()),
    };
    let mut run = Run {
        resolve: &resolve,
        read: &mut read,
        docs: HashMap::new(),
        stack: vec![],
        active: HashMap::new(),
        names: HashMap::new(),
        used: HashSet::new(),
        pending: VecDeque::new(),
    };
    let mut result = run.walk(schema, &doc, "", 0)?;
    if !matches!(result, Value::Bool(_) | Value::Object(_)) {
        return Err(SchemaRefError {
            code: "schema-invalid",
            message: "a Schema must be an object or a boolean".into(),
            path: file.into(),
        });
    }
    if !run.pending.is_empty() {
        let mut defs = Object::new();
        while let Some(d) = run.pending.pop_front() {
            let value = run.enter(&d.key, &d.value, &d.doc, &d.fragment, 0)?;
            defs.set(&run.names[&d.key], value);
        }
        if let Value::Object(obj) = &mut result {
            Arc::make_mut(obj).set("$defs", Value::object(defs));
        }
    }
    Ok(result)
}

impl Run<'_> {
    fn enter(
        &mut self,
        key: &str,
        v: &Value,
        doc: &Document,
        loc: &str,
        depth: usize,
    ) -> ResultValue {
        self.active.insert(key.into(), depth);
        self.stack.push(key.into());
        let result = self.walk(v, doc, loc, depth);
        self.stack.pop();
        self.active.remove(key);
        result
    }

    fn target(&mut self, r: &str, doc: &Document, loc: &str, depth: usize) -> ResultValue {
        let error = |code, message| SchemaRefError {
            code,
            message,
            path: format!("{}#{loc}", doc.file),
        };
        let (part, fragment) = r.split_once('#').unwrap_or((r, ""));
        if !fragment.is_empty() && !fragment.starts_with('/') {
            return Err(error(
                "ref-unsupported",
                format!("$ref '{r}': only a JSON Pointer fragment is supported"),
            ));
        }
        if part.split_once(':').is_some_and(|(scheme, _)| {
            scheme.starts_with(|c: char| c.is_ascii_alphabetic())
                && scheme
                    .bytes()
                    .all(|c| c.is_ascii_alphanumeric() || b"+.-".contains(&c))
        }) {
            return Err(error("ref-unsupported",format!("$ref '{r}': only a local file is resolved, fetch the remote Schema into a file")));
        }
        let target = if part.is_empty() {
            doc.clone()
        } else {
            let base = match doc.file.rsplit_once('/') {
                Some(("", _)) => "/",
                Some((dir, _)) => dir,
                None => ".",
            };
            let file = (self.resolve)(base, part).ok_or_else(|| {
                error(
                    "ref-outside-root",
                    format!("$ref refers to a file outside the root directory: {part}"),
                )
            })?;
            if let Some(known) = self.docs.get(&file) {
                known.clone()
            } else {
                let root = (self.read)(&file).map_err(|e| {
                    error("ref-unresolved", format!("$ref file is unreadable: {e}"))
                })?;
                let d = Document {
                    file: file.clone(),
                    root: Rc::new(root),
                };
                self.docs.insert(file, d.clone());
                d
            }
        };
        let tokens =
            pointer_tokens(fragment, true).map_err(|e| error("ref-unsupported", e.to_string()))?;
        let value = value_at(&target.root, &tokens).ok_or_else(|| SchemaRefError {
            code: "ref-unresolved",
            message: format!("$ref '#{fragment}' does not point to a value"),
            path: format!("{}#{loc}", target.file),
        })?;
        let key = format!("{}#{fragment}", target.file);
        let Some(&start) = self.active.get(&key) else {
            return self.enter(&key, value, &target, loc, depth);
        };
        if depth == start
            || tokens.len() < 2
            || !DEFINITIONS.contains(&tokens[tokens.len() - 2].as_str())
        {
            return Err(error(
                "ref-cycle",
                format!("$ref '{r}' is cyclic: {} -> {key}", self.stack.join(" -> ")),
            ));
        }
        let name = self.names.entry(key.clone()).or_insert_with(|| {
            let base = tokens.last().unwrap();
            let mut name = base.clone();
            let mut n = 2;
            while !self.used.insert(name.clone()) {
                name = format!("{base}{n}");
                n += 1;
            }
            self.pending.push_back(Definition {
                key,
                doc: target.clone(),
                value: value.clone(),
                fragment: fragment.into(),
            });
            name
        });
        let mut out = Object::new();
        out.set(
            "$ref",
            Value::string(format!("#{}", pointer_of(&["$defs", name.as_str()]))),
        );
        Ok(Value::object(out))
    }

    fn walk(&mut self, node: &Value, doc: &Document, loc: &str, depth: usize) -> ResultValue {
        if let Value::Array(items) = node {
            return items
                .iter()
                .enumerate()
                .map(|(i, item)| self.walk(item, doc, &format!("{loc}/{i}"), depth))
                .collect::<Result<Vec<_>, _>>()
                .map(Value::Array);
        }
        let Some(obj) = node.as_object() else {
            return Ok(node.clone());
        };
        let mut out = Object::new();
        let mut base = None;
        for (k, v) in obj.iter() {
            if let ("$ref", Value::String(r)) = (k, v) {
                base = Some(self.target(r, doc, loc, depth)?);
                continue;
            }
            if DEFINITIONS.contains(&k) {
                continue;
            }
            if DATA.contains(&k) {
                out.set(k, v.clone());
                continue;
            }
            let inner = depth + usize::from(PARTS.contains(&k));
            if let Some(props) = v.as_object().filter(|_| MAPS.contains(&k)) {
                let mut children = Object::new();
                for (name, sub) in schema_members(props) {
                    children.set(
                        name,
                        self.walk(sub, doc, &format!("{loc}/{k}/{name}"), inner)?,
                    );
                }
                out.set(k, Value::object(children));
            } else {
                out.set(k, self.walk(v, doc, &format!("{loc}/{k}"), inner)?);
            }
        }
        let Some(mut target) = base else {
            return Ok(Value::object(out));
        };
        if out.is_empty() {
            return Ok(target);
        }
        let Value::Object(ref mut object) = target else {
            return Err(SchemaRefError {
                code: "ref-unsupported",
                message: "$ref to a boolean Schema cannot have sibling keywords".into(),
                path: format!("{}#{loc}", doc.file),
            });
        };
        let separate = needs_ref_scope(object, &out);
        let object = Arc::make_mut(object);
        for (k, v) in out.iter() {
            if !ANNOTATIONS.contains(&k)
                && object.has(k)
                && !canonical_equal(object.get(k), Some(v))
            {
                return Err(SchemaRefError{code:"ref-unsupported",message:format!("the keyword '{k}' is next to a $ref and also in the referenced Schema with a different value; a conjunction cannot be merged into one keyword"),path:format!("{}#{loc}/{k}",doc.file)});
            }
            if !separate || k == "x-ssot-violation" {
                object.set(k, v.clone());
            }
        }
        if separate {
            let mut branches = vec![target];
            if let Some(Value::Array(rest)) = out.get("allOf") {
                branches.extend_from_slice(rest);
            }
            out.set("allOf", Value::Array(branches));
            return Ok(Value::object(out));
        }
        Ok(target)
    }
}
