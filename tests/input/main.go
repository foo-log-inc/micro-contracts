package main

import (
  "encoding/json"
  "input"
  "os"
)

func main() {
  var rows [][]any
  if err := json.NewDecoder(os.Stdin).Decode(&rows); err != nil { panic(err) }
  values := make([]any, len(rows))
  for i, a := range rows {
    values[i] = input.Coerce(a[0].(string), a[1].(string), a[2].(bool), a[3], a[4].(bool), a[5])
  }
  if err := json.NewEncoder(os.Stdout).Encode(values); err != nil { panic(err) }
}
