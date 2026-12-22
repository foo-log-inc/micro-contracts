#[path = "../../src/generated/input/rust/mod.rs"]
mod input;

use serde_json::Value;

fn main() {
    let rows: Vec<Value> = serde_json::from_reader(std::io::stdin()).unwrap();
    let values: Vec<_> = rows.into_iter().map(|mut a| {
        let value = a[3].take();
        let default = a[5].take();
        input::coerce(a[0].as_str().unwrap(), a[1].as_str().unwrap(), a[2].as_bool().unwrap(),
                      value, a[4].as_bool().unwrap(), default)
    }).collect();
    println!("{}", serde_json::to_string(&values).unwrap());
}
