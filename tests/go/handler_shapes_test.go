// handler-shapes の生成先（module user）に置き、FIXTURES に同じ契約のディレクトリを指定する。
package generated

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"testing"

	"user/input/ssotcheck"
	"user/types/field1"
)

type shapes struct {
	t      *testing.T
	params map[string][]string
	calls  []string
	score  bool
}

func (s *shapes) check(name string, values []ssotcheck.WireValue) {
	s.t.Helper()
	want := s.params[name]
	if len(values) != len(want) {
		s.t.Fatalf("%s の要素数 %d", name, len(values))
	}
	for i, v := range values {
		if str := v.StringOrNil(); str == nil || *str != want[i] {
			s.t.Errorf("%s[%d] が一致しません", name, i)
		}
	}
}

func (s *shapes) Collect(_ *http.Request, list, tags, keys []ssotcheck.WireValue) *Response {
	s.calls = append(s.calls, "collect")
	s.check("X-List", list)
	s.check("tags", tags)
	s.check("keys", keys)
	return nil
}

func (s *shapes) Entries(_ *http.Request, ids, tags, keys []ssotcheck.WireValue, body field1.Self) Response {
	s.calls = append(s.calls, "entries")
	s.check("ids", ids)
	s.check("tags", tags)
	s.check("keys", keys)
	if len(body.Rows) != 2 || len(body.Rows[0]) != 2 || len(body.Rows[1]) != 0 {
		s.t.Fatal(body.Rows)
	}
	first, second := body.Rows[0][0], body.Rows[0][1]
	if first.Label != nil || second.Label != nil || first.Score == nil || second.Score != nil {
		s.t.Fatal("省略、既定値、null が一致しません")
	}
	if s.score {
		if value := first.Score.IntOrNil(); value == nil || *value != 7 {
			s.t.Fatal(first.Score)
		}
	} else if first.Score.WireType() != "null" {
		s.t.Fatal(first.Score)
	}
	if first.Extra == nil || len(first.Extra.Entries) != 1 || first.Extra.Entries[0].Key != "enabled" {
		s.t.Fatal(first.Extra)
	}
	if b := first.Extra.Entries[0].Val.BoolOrNil(); b == nil || !*b {
		s.t.Fatal(first.Extra)
	}
	return Response{Status: http.StatusNoContent}
}

func TestHandlerShapes(t *testing.T) {
	data, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), "http.json"))
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Method, URL string
		Headers     map[string]string
		Body        json.RawMessage
		Status      int
		Calls       []string
		Params      map[string][]string
	}
	if err := json.Unmarshal(data, &cases); err != nil {
		t.Fatal(err)
	}
	for _, c := range cases {
		for _, score := range []bool{false, true} {
			if score {
				c.Body = bytes.Replace(c.Body, []byte(`"score":null`), []byte(`"score":7`), 1)
			}
			r := httptest.NewRequest(c.Method, c.URL, bytes.NewReader(c.Body))
			for k, v := range c.Headers {
				r.Header.Set(k, v)
			}
			s := &shapes{t: t, params: c.Params, score: score}
			w := httptest.NewRecorder()
			NewHandler(s, s).ServeHTTP(w, r)
			if w.Code != c.Status || !reflect.DeepEqual(s.calls, c.Calls) {
				t.Fatal(w.Code, s.calls)
			}
		}
	}
}
