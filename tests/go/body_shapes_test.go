// body-shapes の生成先（module user）で、入力の検査と型への変換を合わせて確かめる。
package generated

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestBodyShapes(t *testing.T) {
	data, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), "cases.json"))
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Op   string
		Body json.RawMessage
	}
	if err := json.Unmarshal(data, &cases); err != nil {
		t.Fatal(err)
	}
	for _, tc := range cases {
		t.Run(tc.Op, func(t *testing.T) {
			var status int
			switch tc.Op {
			case "scalars":
				v, code := decodeScalars(tc.Body)
				status = code
				if code == 0 && !(v.Id == 1 && *v.Name == "n" && *v.Ratio == 2 && *v.Flag) {
					t.Fatal(v)
				}
			case "nullable":
				v, code := decodeNullable(tc.Body)
				status = code
				if code == 0 && !(*v.A == "s" && v.B.Set && *v.B.Value == 4 && v.C.Set && (*v.C.Value)[0] == "x" && v.D.Set && *v.D.Value == "z") {
					t.Fatal(v)
				}
			case "nested":
				v, code := decodeNested(tc.Body)
				status = code
				if code == 0 && !(*v.Inner.Name == "a" && *v.Inner.Size == 2) {
					t.Fatal(v)
				}
			case "reference":
				v, code := decodeReference(tc.Body)
				status = code
				if code == 0 && !(*v.Label == "a" && *v.Count == 2) {
					t.Fatal(v)
				}
			case "lists":
				v, code := decodeLists(tc.Body)
				status = code
				if code == 0 && !(*(*v.Items)[0].Label == "a" && *(*v.Items)[0].Count == 1 && (*v.Tags)[0] == "t" && *(*v.Rows)[0].N == 2) {
					t.Fatal(v)
				}
			case "extras":
				v, code := decodeExtras(tc.Body)
				status = code
				if code == 0 && !(*v.Known == 1.5 && *v.Rest["more"].Entries[0].Val.Items[1].FloatOrNil() == 2.5) {
					t.Fatal(v)
				}
			case "whole_list":
				v, code := decodeWholeList(tc.Body)
				status = code
				if code == 0 && !(*(*v)[0].Label == "a" && *(*v)[0].Count == 1) {
					t.Fatal(v)
				}
			case "whole_nullable":
				v, code := decodeWholeNullable(tc.Body)
				status = code
				if code == 0 && !(*v == 7) {
					t.Fatal(v)
				}
			default:
				t.Fatal(tc.Op)
			}
			if status != 0 {
				t.Fatal(status)
			}
		})
	}
}

func TestBodyNumbers(t *testing.T) {
	for _, tc := range []struct {
		input string
		value int64
	}{
		{"9007199254740993", 9007199254740993},
		{"9223372036854775807", 9223372036854775807},
		{"-9223372036854775808", -9223372036854775808},
		{"4.2e1", 42},
		{"1.0", 1},
	} {
		v, status := decodeWholeNullable([]byte(tc.input))
		if status != 0 || v == nil || *v != tc.value {
			t.Errorf("%s: %v %d", tc.input, v, status)
		}
	}
	for _, n := range []string{"9223372036854775808", "-9223372036854775809", "9007199254740992.0", "1.5", "1e999"} {
		if _, status := decodeWholeNullable([]byte(n)); status != 400 {
			t.Errorf("%s: %d", n, status)
		}
	}
	if v, status := decodeWholeNullable([]byte("null")); v != nil || status != 0 {
		t.Fatal(v, status)
	}
}
