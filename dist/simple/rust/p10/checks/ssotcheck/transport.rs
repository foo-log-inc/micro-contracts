use super::leaves::*;
use super::{Js, Value, WireValue, WireRow, BehaviorError, json_of_wire, wire_of_json};
/// A standard Leaf of this runtime: the names of its parameters in the order of the signature, and the function.
pub type StdLeaf = (&'static [&'static str], fn(&[Value]) -> Js<Value>);

/// The standard Leaf `leaf` (a method of the class Std of leaves/std.ts), or `None` when there is no such Leaf.
pub fn std_leaf(leaf: &str) -> Option<StdLeaf> {
    Some(match leaf {
        "walkSchema" => (&["schema"], |a| std_walk_schema(&a[0])),
        "exampleFromSchema" => (&["schema"], |a| std_example_from_schema(&a[0])),
        "reachable" => (&["nodes", "edges", "start"], |a| std_reachable(&a[0], &a[1], &a[2])),
        "topologicalOrder" => (&["nodes", "edges"], |a| std_topological_order(&a[0], &a[1])),
        "deepMerge" => (&["base", "overlay"], |a| std_deep_merge(&a[0], &a[1])),
        "findCycle" => (&["edges"], |a| std_find_cycle(&a[0])),
        "cycleClosingEdges" => (&["edges"], |a| std_cycle_closing_edges(&a[0])),
        "matches" => (&["value", "pattern"], |a| std_matches(&a[0], &a[1])),
        "anyMatches" => (&["values", "pattern"], |a| std_any_matches(&a[0], &a[1])),
        "flattenAllOf" => (&["schema"], |a| std_flatten_all_of(&a[0])),
        "schemaLint" => (&["schema"], |a| std_schema_lint(&a[0])),
        "schemaProperties" => (&["schema"], |a| std_schema_properties(&a[0])),
        "memberNames" => (&["value"], |a| std_member_names(&a[0])),
        "jsonText" => (&["value"], |a| std_json_text(&a[0])),
        "urlPathname" => (&["url"], |a| std_url_pathname(&a[0])),
        _ => return None,
    })
}

/// The names of the standard Leaves, every method of the class Std of leaves/std.ts.
pub const STD_LEAF_NAMES: [&str; 15] = [
    "walkSchema",
    "exampleFromSchema",
    "reachable",
    "topologicalOrder",
    "deepMerge",
    "findCycle",
    "cycleClosingEdges",
    "matches",
    "anyMatches",
    "flattenAllOf",
    "schemaLint",
    "schemaProperties",
    "memberNames",
    "jsonText",
    "urlPathname",
];

/// The leaf transport of bc for the standard Leaf `leaf` (the function `leaf_<leaf>` of the code generated for a Contract calls it): the ports of `payload` by
/// the names of the parameters, as JSON values, and the result as a wire value. A Leaf that throws is the failure `LEAF_FAILURE` with its message.
pub fn std_transport(leaf: &str, mut payload: WireRow) -> Result<WireValue, BehaviorError> {
    let (params, call) = std_leaf(leaf).ok_or_else(|| {
        BehaviorError::new(
            "LEAF_FAILURE",
            format!("the runtime has no standard Leaf {}", leaf),
        )
    })?;
    let args: Vec<Value> = params
        .iter()
        .map(|name| payload.take(name).map_or(Value::Null, |v| json_of_wire(&v)))
        .collect();
    call(&args)
        .map(|result| wire_of_json(&result))
        .map_err(|e| BehaviorError::new("LEAF_FAILURE", e.message))
}
