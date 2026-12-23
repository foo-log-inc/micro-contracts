// The standard Leaves (the class Std of leaves/std.ts; the bodies of the Leaves that read a Schema or a value are in src/std-schema-leaves.ts and
// src/schema-flatten.ts). A Leaf takes JSON values and returns a JSON value; an exception of the TypeScript implementation is the error (its message).
// `matches` and `anyMatches` read the pattern by the regular expression dialect of behavior-contracts (`ecma_pattern`).

use std::collections::{HashMap, HashSet};

use super::json::{js_string, json_text, strict_equals};
use super::pattern::ecma_pattern;
use super::pointer::pointer_of;
use super::url::parse_url;
use super::value::{member, Js, JsError, Object, Value};

/// The key of a node of a graph in a JavaScript Map (SameValueZero): a string by itself, any other JSON value by its JSON text.
fn node_key(v: Option<&Value>) -> String {
    match v {
        Some(Value::String(s)) => format!("s{}", s),
        Some(v) => format!("j{}", json_text(v)),
        None => "u".to_string(),
    }
}

/// A node of a graph: `edge.from` or `edge.to`, undefined when the edge has no such member.
type Node = Option<Value>;

fn node_value(node: &Node) -> Value {
    // An undefined node is written as null in a JSON result (JSON.stringify of an array).
    node.clone().unwrap_or(Value::Null)
}

/// The Map from a node to the nodes it refers to, in the order of first insertion.
struct OrderedGraph {
    nodes: Vec<Node>,
    next: HashMap<String, Vec<Node>>,
}

fn edges_of(edges: &Value) -> Js<Vec<(Node, Node)>> {
    let Value::Array(list) = edges else {
        return Err(JsError::new("edges is not iterable"));
    };
    list.iter()
        .map(|edge| match edge {
            Value::Object(_)
            | Value::Array(_)
            | Value::String(_)
            | Value::Number(_)
            | Value::Bool(_) => Ok((
                member(edge, "from").map(|v| v.into_owned()),
                member(edge, "to").map(|v| v.into_owned()),
            )),
            Value::Null => Err(JsError::new(
                "Cannot read properties of null (reading 'from')",
            )),
        })
        .collect()
}

fn index_of_node(path: &[Node], node: &Node) -> Option<usize> {
    let key = node_key(node.as_ref());
    path.iter().position(|p| node_key(p.as_ref()) == key)
}

fn graph_of(edges: &Value, distinct: bool) -> Js<OrderedGraph> {
    let mut graph = OrderedGraph {
        nodes: Vec::new(),
        next: HashMap::new(),
    };
    for (from, to) in edges_of(edges)? {
        let key = node_key(from.as_ref());
        let targets = graph.next.entry(key).or_insert_with(|| {
            graph.nodes.push(from.clone());
            Vec::new()
        });
        if !distinct || index_of_node(targets, &to).is_none() {
            targets.push(to);
        }
    }
    Ok(graph)
}

/// `Std.findCycle(edges)`: the nodes of one cycle in the directed graph of `edges`, in the order of the edges (empty when there is none).
pub fn std_find_cycle(edges: &Value) -> Js<Value> {
    let graph = graph_of(edges, false)?;
    let mut done: HashSet<String> = HashSet::new();
    let mut path: Vec<Node> = Vec::new();
    fn visit(
        graph: &OrderedGraph,
        node: &Node,
        done: &mut HashSet<String>,
        path: &mut Vec<Node>,
    ) -> Option<Vec<Node>> {
        if let Some(at) = index_of_node(path, node) {
            return Some(path[at..].to_vec());
        }
        let key = node_key(node.as_ref());
        if done.contains(&key) {
            return None;
        }
        path.push(node.clone());
        for to in graph.next.get(&key).map(Vec::as_slice).unwrap_or(&[]) {
            if let Some(cycle) = visit(graph, to, done, path) {
                return Some(cycle);
            }
        }
        path.pop();
        done.insert(key);
        None
    }
    for node in &graph.nodes {
        if let Some(cycle) = visit(&graph, node, &mut done, &mut path) {
            return Ok(Value::Array(cycle.iter().map(node_value).collect()));
        }
    }
    Ok(Value::Array(Vec::new()))
}

/// `Std.cycleClosingEdges(edges)`: every edge that closes a cycle in a depth-first search, with the path of that cycle (`{from, to, path}`).
pub fn std_cycle_closing_edges(edges: &Value) -> Js<Value> {
    let graph = graph_of(edges, true)?;
    let mut visited: HashSet<String> = HashSet::new();
    let mut path: Vec<Node> = Vec::new();
    let mut closing: Vec<Value> = Vec::new();
    fn visit(
        graph: &OrderedGraph,
        node: &Node,
        visited: &mut HashSet<String>,
        path: &mut Vec<Node>,
        closing: &mut Vec<Value>,
    ) {
        let key = node_key(node.as_ref());
        visited.insert(key.clone());
        path.push(node.clone());
        for to in graph.next.get(&key).map(Vec::as_slice).unwrap_or(&[]) {
            if let Some(at) = index_of_node(path, to) {
                let mut cycle: Vec<Value> = path[at..].iter().map(node_value).collect();
                cycle.push(node_value(to));
                let mut o = Object::new();
                // A member whose value is undefined is not written (JSON.stringify).
                if let Some(from) = node {
                    o.set("from", from.clone());
                }
                if let Some(to) = to {
                    o.set("to", to.clone());
                }
                o.set("path", Value::Array(cycle));
                closing.push(Value::object(o));
            } else if !visited.contains(&node_key(to.as_ref())) {
                visit(graph, to, visited, path, closing);
            }
        }
        path.pop();
    }
    for node in &graph.nodes {
        if !visited.contains(&node_key(node.as_ref())) {
            visit(&graph, node, &mut visited, &mut path, &mut closing);
        }
    }
    Ok(Value::Array(closing))
}

/// `Std.matches(value, pattern)`: whether `value` matches the regular expression `pattern` anywhere, by the dialect of behavior-contracts (`ecma_pattern`); a
/// pattern outside the dialect is the error with its reason.
pub fn std_matches(value: &Value, pattern: &Value) -> Js<Value> {
    Ok(Value::Bool(
        ecma_pattern(&js_string(pattern))?.is_match(&js_string(value)),
    ))
}

/// `Std.anyMatches(values, pattern)`: whether one of `values` matches `pattern` (as `std_matches`); false for no value. The pattern is read also when there
/// is no value.
pub fn std_any_matches(values: &Value, pattern: &Value) -> Js<Value> {
    let expression = ecma_pattern(&js_string(pattern))?;
    Ok(Value::Bool(
        values
            .as_array()
            .unwrap_or(&[])
            .iter()
            .any(|value| expression.is_match(&js_string(value))),
    ))
}

/// A problem of a value against a Schema (`{path, reason}`).
// The keywords of src/schema-flatten.ts.
fn is_flatten_schema_map(keyword: &str) -> bool {
    matches!(
        keyword,
        "properties" | "patternProperties" | "dependentSchemas" | "$defs" | "definitions"
    )
}
fn is_flatten_schema(keyword: &str) -> bool {
    matches!(
        keyword,
        "items"
            | "additionalProperties"
            | "contains"
            | "propertyNames"
            | "not"
            | "if"
            | "then"
            | "else"
            | "unevaluatedProperties"
            | "unevaluatedItems"
            | "contentSchema"
    )
}
fn is_flatten_schema_list(keyword: &str) -> bool {
    matches!(keyword, "allOf" | "anyOf" | "oneOf" | "prefixItems")
}
const NOT_COMBINED: &[&str] = &[
    "additionalProperties",
    "unevaluatedProperties",
    "unevaluatedItems",
    "patternProperties",
    "dependentSchemas",
    "$ref",
    "if",
    "then",
    "else",
];
const KEYWORD_GROUPS: &[&[&str]] = &[
    &["prefixItems", "items", "additionalItems"],
    &["contains", "minContains", "maxContains"],
];

/// `Object.is` for JSON values and undefined (`None`): +0 and -0 differ, an object is only itself.
fn object_is(a: Option<&Value>, b: Option<&Value>) -> bool {
    match (a, b) {
        (None, None) => true,
        (Some(Value::Number(x)), Some(Value::Number(y))) => {
            (x == y && (*x != 0.0 || x.is_sign_negative() == y.is_sign_negative()))
                || (x.is_nan() && y.is_nan())
        }
        (Some(x), Some(y)) => strict_equals(x, y),
        _ => false,
    }
}

/// `deepEqual` of src/canonical.ts: `Object.is`, else the JSON texts of two values that are not both objects, else the same elements or members.
pub(super) fn canonical_equal(a: Option<&Value>, b: Option<&Value>) -> bool {
    if object_is(a, b) {
        return true;
    }
    match (a, b) {
        (Some(Value::Array(x)), Some(Value::Array(y))) => {
            x.len() == y.len()
                && x.iter()
                    .zip(y)
                    .all(|(p, q)| canonical_equal(Some(p), Some(q)))
        }
        (Some(Value::Array(_)), Some(Value::Object(_)))
        | (Some(Value::Object(_)), Some(Value::Array(_))) => false,
        (Some(Value::Object(x)), Some(Value::Object(y))) => {
            x.len() == y.len()
                && x.iter()
                    .all(|(k, v)| y.get(k).is_some_and(|w| canonical_equal(Some(v), Some(w))))
        }
        // JSON.stringify of undefined is undefined, which equals only undefined (Object.is caught both undefined).
        (None, _) | (_, None) => false,
        (Some(x), Some(y)) => json_text(x) == json_text(y),
    }
}

/// A list of values that may hold undefined, compared as `deepEqual` compares two arrays.
fn canonical_equal_lists(a: &[Option<&Value>], b: &[Option<&Value>]) -> bool {
    a.len() == b.len() && a.iter().zip(b).all(|(x, y)| canonical_equal(*x, *y))
}

fn flatten_children(schema: &Object) -> Object {
    let mut out = Object::new();
    for (keyword, value) in schema.iter() {
        let flat = match value {
            Value::Object(m) if is_flatten_schema_map(keyword) => Value::object(
                m.iter()
                    .map(|(name, sub)| (name, flatten_all_of(sub)))
                    .collect::<Object>(),
            ),
            _ if is_flatten_schema(keyword) => flatten_all_of(value),
            Value::Array(list) if is_flatten_schema_list(keyword) => {
                Value::Array(list.iter().map(flatten_all_of).collect())
            }
            _ => value.clone(),
        };
        out.set(keyword, flat);
    }
    out
}

fn combine(parts: &[&Object]) -> Option<Object> {
    if parts
        .iter()
        .any(|part| NOT_COMBINED.iter().any(|keyword| part.has(keyword)))
    {
        return None;
    }
    for group in KEYWORD_GROUPS {
        let values: Vec<Vec<Option<&Value>>> = parts
            .iter()
            .filter(|part| group.iter().any(|keyword| part.has(keyword)))
            .map(|part| group.iter().map(|keyword| part.get(keyword)).collect())
            .collect();
        if values
            .iter()
            .any(|value| !canonical_equal_lists(value, &values[0]))
        {
            return None;
        }
    }
    let mut result = Object::new();
    let mut property_names: Vec<String> = Vec::new();
    let mut properties: HashMap<String, Vec<Value>> = HashMap::new();
    let mut required: Vec<String> = Vec::new();
    for part in parts {
        for (keyword, value) in part.iter() {
            if keyword == "properties" {
                let o = value.as_object()?;
                for (name, sub) in o.iter() {
                    if !properties.contains_key(name) {
                        property_names.push(name.to_string());
                    }
                    properties
                        .entry(name.to_string())
                        .or_default()
                        .push(sub.clone());
                }
            } else if keyword == "required" {
                let list = value.as_array()?;
                if !list.iter().all(|name| name.as_str().is_some()) {
                    return None;
                }
                for name in list.iter().filter_map(Value::as_str) {
                    if !required.iter().any(|r| r == name) {
                        required.push(name.to_string());
                    }
                }
            } else if !result.has(keyword) {
                result.set(keyword, value.clone());
            } else if !canonical_equal(result.get(keyword), Some(value)) {
                return None;
            }
        }
    }
    if !property_names.is_empty() {
        let mut combined = Object::new();
        for name in &property_names {
            let subs = properties.remove(name).unwrap_or_default();
            if subs.len() == 1 {
                combined.set(
                    name.as_str(),
                    subs.into_iter().next().unwrap_or(Value::Null),
                );
            } else {
                let mut all_of = Object::new();
                all_of.set("allOf", Value::Array(subs));
                combined.set(name.as_str(), flatten_all_of(&Value::object(all_of)));
            }
        }
        result.set("properties", Value::object(combined));
    }
    if !required.is_empty() {
        result.set(
            "required",
            Value::Array(required.into_iter().map(Value::String).collect()),
        );
    }
    Some(result)
}

/// `flattenAllOf` of src/schema-flatten.ts (`Std.flattenAllOf`): `schema` with each `allOf` combined into the Schema that holds it where that does not
/// change the meaning, at every depth.
pub fn flatten_all_of(schema: &Value) -> Value {
    let Value::Object(o) = schema else {
        return schema.clone();
    };
    let flat = flatten_children(o);
    let Some(Value::Array(list)) = flat.get("allOf") else {
        return Value::object(flat);
    };
    let Some(items) = list
        .iter()
        .map(Value::as_object)
        .collect::<Option<Vec<&Object>>>()
    else {
        return Value::object(flat);
    };
    let parent = flat.without("allOf");
    let mut parts: Vec<&Object> = vec![&parent];
    parts.extend(items);
    match combine(&parts) {
        Some(combined) => Value::object(combined),
        None => Value::object(flat),
    }
}

/// `Std.flattenAllOf(schema)`.
pub fn std_flatten_all_of(schema: &Value) -> Js<Value> {
    Ok(flatten_all_of(schema))
}

fn finding(path: &str, code: &str) -> Value {
    let mut o = Object::new();
    o.set("path", Value::string(path));
    o.set("code", Value::string(code));
    Value::object(o)
}

/// `Std.schemaLint(schema)`: the `required` names that `properties` does not have and the empty `enum`s, in `schema` and the Schemas of `properties`,
/// `items`, `additionalProperties`, `allOf`, `anyOf` and `oneOf` at any depth.
pub fn std_schema_lint(schema: &Value) -> Js<Value> {
    fn walk(node: Option<&Value>, tokens: &[String], findings: &mut Vec<Value>) {
        let Some(Value::Object(o)) = node else {
            return;
        };
        let with = |more: &[&str]| -> Vec<String> {
            tokens
                .iter()
                .cloned()
                .chain(more.iter().map(|s| s.to_string()))
                .collect()
        };
        let properties = o.get("properties").and_then(Value::as_object);
        if let (Some(Value::Array(required)), Some(props)) = (o.get("required"), properties) {
            for (index, name) in required.iter().enumerate() {
                if name.as_str().is_some_and(|s| !props.has(s)) {
                    findings.push(finding(
                        &pointer_of(&with(&["required", &index.to_string()])),
                        "required-not-in-properties",
                    ));
                }
            }
        }
        if o.get("enum")
            .and_then(Value::as_array)
            .is_some_and(<[Value]>::is_empty)
        {
            findings.push(finding(&pointer_of(tokens), "empty-enum"));
        }
        if let Some(props) = properties {
            for (name, sub) in props.iter() {
                walk(Some(sub), &with(&["properties", name]), findings);
            }
        }
        for keyword in ["items", "additionalProperties"] {
            walk(o.get(keyword), &with(&[keyword]), findings);
        }
        for keyword in ["allOf", "anyOf", "oneOf"] {
            if let Some(Value::Array(list)) = o.get(keyword) {
                for (i, sub) in list.iter().enumerate() {
                    walk(Some(sub), &with(&[keyword, &i.to_string()]), findings);
                }
            }
        }
    }
    let mut findings = Vec::new();
    walk(Some(schema), &[], &mut findings);
    Ok(Value::Array(findings))
}

/// `Std.schemaProperties(schema)`: the members of `properties` of `schema`, each `{name, required, type, enum}` (`null` when absent).
pub fn std_schema_properties(schema: &Value) -> Js<Value> {
    let Some(properties) = schema
        .as_object()
        .and_then(|o| o.get("properties"))
        .and_then(Value::as_object)
    else {
        return Ok(Value::Array(Vec::new()));
    };
    let required = schema
        .as_object()
        .and_then(|o| o.get("required"))
        .and_then(Value::as_array)
        .unwrap_or(&[]);
    let out = properties
        .iter()
        .map(|(name, property)| {
            let mut p = Object::new();
            p.set("name", Value::string(name));
            p.set(
                "required",
                Value::Bool(required.iter().any(|r| r.is_str(name))),
            );
            let property = property.as_object();
            p.set(
                "type",
                property
                    .and_then(|o| o.get("type"))
                    .cloned()
                    .unwrap_or(Value::Null),
            );
            p.set(
                "enum",
                property
                    .and_then(|o| o.get("enum"))
                    .filter(|e| e.as_array().is_some())
                    .cloned()
                    .unwrap_or(Value::Null),
            );
            Value::object(p)
        })
        .collect();
    Ok(Value::Array(out))
}

/// `Std.memberNames(value)`: the names of the members of `value` in the order of the document (empty when it is not an object).
pub fn std_member_names(value: &Value) -> Js<Value> {
    Ok(Value::Array(
        value
            .as_object()
            .map(|o| o.keys().map(Value::string).collect())
            .unwrap_or_default(),
    ))
}

/// `Std.jsonText(value)`.
pub fn std_json_text(value: &Value) -> Js<Value> {
    Ok(Value::String(json_text(value)))
}

/// `Std.urlPathname(url)`: the pathname of the URL as the WHATWG URL Standard parses it, or null when it is not a URL.
pub fn std_url_pathname(url: &Value) -> Js<Value> {
    Ok(parse_url(&js_string(url), None).map_or(Value::Null, |u| Value::String(u.pathname())))
}

pub(super) fn schema_members(props: &Object) -> impl Iterator<Item = (&str, &Value)> {
    props.iter()
}

fn required_names(obj: &Object) -> HashSet<&str> {
    obj.get("required").and_then(Value::as_array).unwrap_or_default()
        .iter().filter_map(Value::as_str).collect()
}

pub fn std_walk_schema(schema: &Value) -> Js<Value> {
    fn visit(node: &Value, path: &str, parent: i64, keyword: &str, name: &str, required: bool, out: &mut Vec<Value>) {
        if !matches!(node, Value::Object(_) | Value::Bool(_)) {
            return;
        }
        let text = |key| node.as_object().and_then(|o| o.get(key)).and_then(Value::as_str).unwrap_or_default();
        let index = out.len() as i64;
        let mut entry = Object::new();
        entry.set("path", Value::string(path));
        entry.set("schema", node.clone());
        entry.set("parent", Value::Number(parent as f64));
        entry.set("keyword", Value::string(keyword));
        entry.set("name", Value::string(name));
        entry.set("type", Value::string(text("type")));
        entry.set("required", Value::Bool(required));
        entry.set("description", Value::string(text("description")));
        entry.set("ref", Value::string(text("$ref")));
        out.push(Value::object(entry));
        let Some(obj) = node.as_object() else { return };
        if let Some(props) = obj.get("properties").and_then(Value::as_object) {
            let names = required_names(obj);
            for (name, child) in schema_members(props) {
                let token = super::pointer::escape_pointer(name);
                visit(child, &format!("{path}/properties/{token}"), index, "properties", name, names.contains(name), out);
            }
        }
        if let Some(child) = obj.get("items") {
            visit(child, &format!("{path}/items"), index, "items", "", false, out);
        }
        for key in ["allOf", "anyOf", "oneOf"] {
            if let Some(items) = obj.get(key).and_then(Value::as_array) {
                for (i, child) in items.iter().enumerate() {
                    visit(child, &format!("{path}/{key}/{i}"), index, key, "", false, out);
                }
            }
        }
    }
    let mut out = Vec::new();
    visit(schema, "", -1, "", "", false, &mut out);
    Ok(Value::Array(out))
}

pub fn std_example_from_schema(schema: &Value) -> Js<Value> {
    fn fields(obj: &Object) -> Value {
        let mut result = Object::new();
        if let Some(props) = obj.get("properties").and_then(Value::as_object) {
            let names = required_names(obj);
            for (key, child) in schema_members(props) {
                if names.contains(key) {
                    result.set(key, example(child, key));
                }
            }
        }
        Value::object(result)
    }

    fn example(node: &Value, name: &str) -> Value {
        let Some(obj) = node.as_object() else { return Value::Null };
        if let Some(value) = obj.get("example").or_else(|| obj.get("const"))
            .or_else(|| obj.get("enum")?.as_array()?.first()) {
            return value.clone();
        }
        let raw_type = obj.get("type");
        let kind = raw_type.and_then(Value::as_str).unwrap_or_default();
        if kind == "string" || (matches!(raw_type, None | Some(Value::Null)) && obj.get("format").and_then(Value::as_str).is_some_and(|f| !f.is_empty())) {
            return Value::string(format!("<{name}>"));
        }
        match kind {
            "integer" | "number" => Value::Number(0.0),
            "boolean" => Value::Bool(false),
            "array" => match obj.get("items") {
                Some(items @ (Value::Object(_) | Value::Array(_))) => Value::Array(vec![example(items, "item")]),
                _ => Value::Array(Vec::new()),
            },
            "object" => fields(obj),
            _ if obj.get("properties").and_then(Value::as_object).is_some() => fields(obj),
            _ => Value::Null,
        }
    }

    Ok(schema.as_object().map(fields).unwrap_or_else(|| Value::object(Object::new())))
}

fn dependencies(edges: &Value) -> impl Iterator<Item = (&str, &str)> {
    edges.as_array().into_iter().flatten().filter_map(|edge| {
        let obj = edge.as_object()?;
        Some((obj.get("from")?.as_str()?, obj.get("to")?.as_str()?))
    })
}

pub fn std_reachable(nodes: &Value, edges: &Value, start: &Value) -> Js<Value> {
    let ids = nodes.as_array().unwrap_or_default();
    let mut next: HashMap<_, Vec<&str>> = ids
        .iter()
        .filter_map(Value::as_str)
        .map(|id| (id, Vec::new()))
        .collect();
    for (from, to) in dependencies(edges) {
        if next.contains_key(to) {
            if let Some(adjacent) = next.get_mut(from) {
                adjacent.push(to);
            }
        }
    }
    let mut seen = HashSet::new();
    let mut stack: Vec<_> = start.as_str().into_iter().collect();
    while let Some(id) = stack.pop() {
        if let Some(adjacent) = next.get(id) {
            for &target in adjacent {
                if seen.insert(target) {
                    stack.push(target);
                }
            }
        }
    }
    Ok(Value::Array(
        ids.iter()
            .filter_map(Value::as_str)
            .filter(|id| seen.contains(id))
            .map(Value::string)
            .collect(),
    ))
}

pub fn std_topological_order(nodes: &Value, edges: &Value) -> Js<Value> {
    use std::cmp::Reverse;
    use std::collections::BinaryHeap;
    let ids = nodes.as_array().unwrap_or_default();
    let mut graph: HashMap<_, (usize, Vec<&str>)> = ids
        .iter()
        .filter_map(Value::as_str)
        .map(|id| (id, (0, Vec::new())))
        .collect();
    for (from, to) in dependencies(edges) {
        if graph.contains_key(from) && graph.contains_key(to) {
            graph.get_mut(from).unwrap().0 += 1;
            graph.get_mut(to).unwrap().1.push(from);
        }
    }
    let mut ready: BinaryHeap<_> = graph
        .iter()
        .filter_map(|(&id, (count, _))| (*count == 0).then_some(Reverse(id)))
        .collect();
    let mut out = Vec::with_capacity(ids.len());
    while let Some(Reverse(id)) = ready.pop() {
        out.push(Value::string(id));
        for user in std::mem::take(&mut graph.get_mut(id).unwrap().1) {
            let count = &mut graph.get_mut(user).unwrap().0;
            *count -= 1;
            if *count == 0 {
                ready.push(Reverse(user));
            }
        }
    }
    if out.len() < ids.len() {
        let mut rest: Vec<_> = graph
            .into_iter()
            .filter_map(|(id, (count, _))| (count > 0).then_some(id))
            .collect();
        rest.sort_unstable();
        out.extend(rest.into_iter().map(Value::string));
    }
    Ok(Value::Array(out))
}

// 出所を持つ合成中の値でも同じ順序で重ねる。左右のオブジェクトが
// どちらも空でない場合だけ両方のメンバーをたどる。
pub(crate) trait Literal: Clone {
    fn entries(&self) -> Option<impl Iterator<Item = (&str, &Self)>>;
    fn member_at(&self, key: &str) -> Option<&Self>;
    fn merged(&self, entries: impl Iterator<Item = (String, Self)>) -> Self;
    fn with_members_of(&self, base: &Self) -> Self;
}

impl Literal for Value {
    fn entries(&self) -> Option<impl Iterator<Item = (&str, &Self)>> {
        Some(self.as_object()?.iter())
    }
    fn member_at(&self, key: &str) -> Option<&Self> {
        self.as_object()?.get(key)
    }
    fn merged(&self, entries: impl Iterator<Item = (String, Self)>) -> Self {
        Value::object(entries.collect())
    }
    fn with_members_of(&self, base: &Self) -> Self {
        base.clone()
    }
}

pub(crate) fn merge_literal<T: Literal>(base: &T, overlay: &T) -> T {
    let (Some(left), Some(right)) = (base.entries(), overlay.entries()) else {
        return overlay.clone();
    };
    if left.size_hint().1 == Some(0) {
        return overlay.clone();
    }
    if right.size_hint().1 == Some(0) {
        return overlay.with_members_of(base);
    }
    let existing = left.map(|(key, old)| {
        let member = match overlay.member_at(key) {
            Some(value) => merge_literal(old, value),
            None => old.clone(),
        };
        (key.to_owned(), member)
    });
    let added = right
        .filter(|(key, _)| base.member_at(key).is_none())
        .map(|(key, value)| (key.to_owned(), value.clone()));
    overlay.merged(existing.chain(added))
}

pub fn std_deep_merge(base: &Value, overlay: &Value) -> Js<Value> {
    Ok(merge_literal(base, overlay))
}
