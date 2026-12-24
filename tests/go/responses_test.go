// tests/fixtures/responses/api.yaml と ov.yaml を Go の preset（module user）で生成した先に置き、FIXTURES に同じフォルダを指定する。
// 要求と期待は cases.json で、TypeScript・Python・PHP・Rust の試験と同じ物を使う。
package generated

import (
	"bytes"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"testing"
)

type responses struct{}

var fixed = User{Id: 1, Name: "a", CreatedAt: "2026-01-01T00:00:00Z"}

func (responses) GetUser(_ *http.Request, id int64) (GetUserResult, error) {
	if id == 1 {
		return GetUser200{Body: fixed}, nil
	}
	return GetUser404{Body: NotFound{Code: "not_found"}}, nil
}
func (responses) User(_ *http.Request, body User) (User, error) { return body, nil }
func (responses) Users(_ *http.Request, body UsersBody) (UsersResponse, error) {
	out := make(UsersResponse, len(body))
	for i, item := range body {
		raw, _ := json.Marshal(item)
		_ = json.Unmarshal(raw, &out[i])
	}
	return out, nil
}
func (responses) Empty(*http.Request) error                       { return nil }
func (responses) None(*http.Request) error                        { return nil }
func (responses) Nullable(*http.Request) (*NullableResponse, error) { return nil, nil }
func (responses) Text(*http.Request) (string, error)              { return "s", nil }
func (responses) Nan(*http.Request) (NanResponse, error)          { return NanResponse{X: math.NaN()}, nil }
func (responses) Raw(*http.Request) (RawResult, error) {
	return Raw406{Body: Response{Status: 299, MediaType: "text/plain", Body: []byte("<p>x</p>")}}, nil
}
func (responses) Respond(*http.Request) (NotFound, error) {
	return NotFound{}, &Respond{Response: Response{Status: 201, Header: http.Header{"Location": {"/x"}}}}
}
func (responses) Error(*http.Request) (NotFound, error) { return NotFound{}, errors.New("detail") }
func (responses) Range(_ *http.Request, s int64) (RangeResult, error) {
	switch {
	case s == 200:
		return Range200{}, nil
	case s >= 200 && s < 300:
		return Range2XX{Status: int(s), Body: NotFound{Code: "r"}}, nil
	}
	return RangeDefault{Status: int(s), Body: NotFound{Code: "d"}}, nil
}
func (responses) Shapes(_ *http.Request, body Shapes) (Shapes, error) { return body, nil }
func (responses) Nulls(_ *http.Request, body Nulls) (Nulls, error)    { return body, nil }
func (responses) Input(*http.Request, int64) error                    { return nil }
func (responses) Hooked(*http.Request) (NotFound, error)              { return NotFound{Code: "h"}, nil }
func (responses) Names(_ *http.Request, body Names) (Names, error)    { return body, nil }
func (responses) Extras(_ *http.Request, body Extras) (Extras, error) { return body, nil }
func (responses) Arrays(_ *http.Request, body Arrays) (Arrays, error) { return body, nil }
func (responses) InternalNames(_ *http.Request, body InternalNames) (InternalNames, error) {
	return body, nil
}

// Fail は前処理の失敗を返す。
func (responses) Fail(*http.Request) (*Response, error) { return nil, errors.New("hook") }

// @verifies FR-104, FR-106, FR-107, FR-124
func TestResponses(t *testing.T) {
	data, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), "cases.json"))
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Id, Method, Url string
		Body            *string
		Status          int
		Type            *string
		Response        *string
		Decimal         bool
		Location        string
		Except          []string
	}
	if err := json.Unmarshal(data, &cases); err != nil {
		t.Fatal(err)
	}
	handler := NewHandler(responses{}, responses{})
	for _, c := range cases {
		if slices.Contains(c.Except, "go") {
			continue
		}
		t.Run(c.Id, func(t *testing.T) {
			var body *bytes.Reader
			if c.Body != nil {
				body = bytes.NewReader([]byte(*c.Body))
			} else {
				body = bytes.NewReader(nil)
			}
			req := httptest.NewRequest(c.Method, c.Url, body)
			if c.Body != nil {
				req.Header.Set("Content-Type", "application/json")
			}
			res := httptest.NewRecorder()
			handler.ServeHTTP(res, req)
			if res.Code != c.Status {
				t.Fatalf("status %d, want %d (%s)", res.Code, c.Status, res.Body.String())
			}
			if c.Response == nil {
				return
			}
			got := res.Body.String()
			if c.Decimal {
				var a, b any
				_ = json.Unmarshal([]byte(got), &a)
				_ = json.Unmarshal([]byte(*c.Response), &b)
				if !reflect.DeepEqual(a, b) {
					t.Fatalf("body %s, want %s", got, *c.Response)
				}
			} else if got != *c.Response {
				t.Fatalf("body %s, want %s", got, *c.Response)
			}
			kind := res.Header().Get("Content-Type")
			if (c.Type == nil && kind != "") || (c.Type != nil && kind != *c.Type) {
				t.Fatalf("content-type %q, want %v", kind, c.Type)
			}
			if c.Location != "" && res.Header().Get("Location") != c.Location {
				t.Fatalf("location %q", res.Header().Get("Location"))
			}
		})
	}
}
