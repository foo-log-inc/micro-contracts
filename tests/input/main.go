package main

import (
  "encoding/json"
  "input"
  "os"
)

// 引数 number のときは coerce の代わりに数の入口（CoerceNumber）を実行する。
func main() {
  var rows [][]any
  if err := json.NewDecoder(os.Stdin).Decode(&rows); err != nil { panic(err) }
  number := len(os.Args) > 1 && os.Args[1] == "number"
  values := make([]any, len(rows))
  for i, a := range rows {
    if number {
      values[i] = input.CoerceNumber(a[3].(string))
      continue
    }
    values[i] = input.Coerce(a[0].(string), a[1].(string), a[2].(bool), a[3], a[4].(bool), a[5])
  }
  if err := json.NewEncoder(os.Stdout).Encode(values); err != nil { panic(err) }
}
