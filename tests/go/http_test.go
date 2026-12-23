// 生成した Go パッケージに置き、FIXTURES に共通入力のディレクトリを指定して go test を実行する。
package generated

import (
	"bytes"
	"encoding/hex"
	"encoding/json"
	"maps"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strconv"
	"strings"
	"testing"
)

type recordingService struct {
	calls    []string
	params   map[string]any
	overlays map[string]any
	mutate   bool
	body     any
	fail     string
}

func (s *recordingService) record(id string, params map[string]any) Response {
	if s.fail == id {
		panic(id)
	}
	s.calls = append(s.calls, id)
	s.params = params
	if id == "posts" {
		return Response{Status: 200, MediaType: "application/json", Body: []byte("[]")}
	}
	return Response{Status: 204, MediaType: "application/json"}
}

// 共通の期待値と照らす時だけ、型付き引数を fixture の形式に戻す。
type params = map[string]any

func add[T any](p params, group, key string, value *T) {
	if value == nil {
		return
	}
	if p[group] == nil {
		p[group] = params{}
	}
	p[group].(params)[key] = *value
}

func (s *recordingService) Posts(_ *http.Request, id string, limit int64) Response {
	return s.record("posts", params{"path": params{"id": id}, "query": params{"limit": limit}})
}
func (s *recordingService) MyTab(_ *http.Request, tab, sid string) Response {
	return s.record("myTab", params{"path": params{"tab": tab}, "cookie": params{"sid": sid}})
}
func (s *recordingService) Activate(_ *http.Request, id, sid string, body any) Response {
	return s.record("activate", params{"path": params{"id": id}, "cookie": params{"sid": sid}})
}
func (s *recordingService) AdminPage(_ *http.Request, page, sid string) Response {
	return s.record("adminPage", params{"path": params{"page": page}, "cookie": params{"sid": sid}})
}
func (s *recordingService) OrgSettings(_ *http.Request, org string) Response {
	return s.record("orgSettings", params{"path": params{"org": org}})
}
func (s *recordingService) GetSecure(_ *http.Request, id string) Response {
	return s.record("getSecure", params{"path": params{"id": id}})
}
func (s *recordingService) PostSecure(_ *http.Request, id string, body any) Response {
	s.body = body
	return s.record("postSecure", params{"path": params{"id": id}})
}
func (s *recordingService) OpenOp(_ *http.Request, id string, limit any) Response {
	return s.record("openOp", params{"path": params{"id": id}, "header": params{"X-Limit": limit}})
}
// 成功の status は service が返す値をそのまま使う。
func statusResponse(kind string) Response {
	status, _ := strconv.Atoi(kind)
	return Response{Status: status, MediaType: "application/json", Body: []byte("null")}
}
func (s *recordingService) Created(_ *http.Request, kind string) Response { return statusResponse(kind) }
func (s *recordingService) Found(_ *http.Request, kind string) Response   { return statusResponse(kind) }
func forwardedParams(injected *int64, sid *string, values *[]any, forwarded *any) params {
	p := params{}
	add(p, "query", "injected", injected)
	add(p, "cookie", "sid", sid)
	add(p, "query", "values", values)
	add(p, "query", "forwarded", forwarded)
	return p
}
func (s *recordingService) GetExtra(_ *http.Request, id string, injected *int64, sid *string, values *[]any, forwarded *any) Response {
	p := forwardedParams(injected, sid, values, forwarded)
	add(p, "path", "id", &id)
	return s.record("getExtra", p)
}
func (s *recordingService) SharedValues(_ *http.Request, injected *int64, sid *string, values *[]any, forwarded *any) Response {
	return s.record("sharedValues", forwardedParams(injected, sid, values, forwarded))
}
func (s *recordingService) Q(_ *http.Request, ids *[]any, lim *int64, opt, composed, maybe, choice, single *any, mixed *int64, mode, serial *any, modes, choices *[]any, flag *bool, userName *int64, str *string, num *int64, ratio *float64) Response {
	p := params{}
	add(p, "query", "ids", ids)
	add(p, "query", "lim", lim)
	add(p, "query", "opt", opt)
	add(p, "query", "composed", composed)
	add(p, "query", "maybe", maybe)
	add(p, "query", "choice", choice)
	add(p, "query", "single", single)
	add(p, "query", "mixed", mixed)
	add(p, "query", "mode", mode)
	add(p, "query", "serial", serial)
	add(p, "query", "modes", modes)
	add(p, "query", "choices", choices)
	add(p, "query", "flag", flag)
	add(p, "query", "user.name", userName)
	add(p, "query", "s", str)
	add(p, "header", "X-Num", num)
	add(p, "query", "ratio", ratio)
	return s.record("q", p)
}
func (s *recordingService) Extra(_ *http.Request, ids *[]any, csv, repeated, numbers, integers *any, limit int64, code *string, one *int64, refs *[]any) Response {
	p := params{}
	add(p, "query", "ids", ids)
	add(p, "query", "csv", csv)
	add(p, "query", "repeated", repeated)
	add(p, "query", "numbers", numbers)
	add(p, "query", "integers", integers)
	add(p, "query", "limit", &limit)
	add(p, "query", "code", code)
	add(p, "query", "one", one)
	add(p, "query", "refs", refs)
	return s.record("extra", p)
}

func (s *recordingService) hook(name string, p params) {
	if s.fail == name {
		panic(name)
	}
	s.calls = append(s.calls, name)
	s.overlays[name] = p
}
func (s *recordingService) First(_ *http.Request, key string) *Response {
	s.hook("first", params{"header": params{"X-Key": key}})
	if key == "deny" {
		return &Response{Status: 401}
	}
	return nil
}
func (s *recordingService) Second(_ *http.Request, ten int64) *Response {
	s.hook("second", params{"header": params{"X-Ten": ten}})
	if ten == 9 {
		return &Response{Status: 403}
	}
	return nil
}
func (s *recordingService) Session(_ *http.Request, sid string) *Response {
	s.hook("session", params{"cookie": params{"sid": sid}})
	if sid == "deny" {
		return &Response{Status: 401}
	}
	return nil
}
func (s *recordingService) Tenant(_ *http.Request, id int64) *Response {
	s.hook("tenant", params{"header": params{"x-tenant": id}})
	return nil
}
func (s *recordingService) Injected(_ *http.Request, ten int64, injected *int64, sid *string, values *[]any, forwarded *any) *Response {
	p := forwardedParams(injected, sid, values, forwarded)
	add(p, "header", "X-Ten", &ten)
	s.hook("injected", p)
	if injected != nil {
		*injected = 99
	}
	if s.mutate {
		(*values)[0] = math.NaN()
	}
	return nil
}

func readCases(t *testing.T, name string, dst any) {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), name))
	if err != nil {
		t.Fatal(err)
	}
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.UseNumber()
	if err := decoder.Decode(dst); err != nil {
		t.Fatal(err)
	}
}

// @verifies CR-001
func TestHTTP(t *testing.T) {
	var cases []struct {
		Name, Method, URL, Body, BodyHex, OperationID string
		Headers                                       map[string]any
		Cookie                                        map[string]string
		Status                                        int
		Calls                                         []string
		Params, OverlayParams                         map[string]any
		NotCalled                                     bool
	}
	var rows []map[string]any
	readCases(t, "http.json", &rows)
	for _, row := range rows {
		if overrides, ok := row["overrides"].(map[string]any); ok {
			if own, ok := overrides["go"].(map[string]any); ok {
				maps.Copy(row, own)
			}
		}
	}
	merged, err := json.Marshal(rows)
	if err != nil {
		t.Fatal(err)
	}
	decoder := json.NewDecoder(bytes.NewReader(merged))
	decoder.UseNumber()
	if err := decoder.Decode(&cases); err != nil {
		t.Fatal(err)
	}
	s := &recordingService{}
	router := NewHandler(s, s)
	for _, c := range cases {
		t.Run(c.OperationID+" "+c.Method+" "+c.URL+" "+c.Name, func(t *testing.T) {
			*s = recordingService{calls: []string{}, overlays: map[string]any{}}
			body := []byte(c.Body)
			if c.BodyHex != "" {
				decoded, err := hex.DecodeString(c.BodyHex)
				if err != nil {
					t.Fatal(err)
				}
				body = decoded
			}
			r := httptest.NewRequest(c.Method, c.URL, bytes.NewReader(body))
			if c.Name == "" && c.Body != "" {
				r.Header.Set("Content-Type", "application/json")
			}
			for k, v := range c.Headers {
				values, ok := v.([]any)
				if !ok {
					values = []any{v}
				}
				r.Header.Del(k)
				for _, value := range values {
					r.Header.Add(k, value.(string))
				}
			}
			for k, v := range c.Cookie {
				r.AddCookie(&http.Cookie{Name: k, Value: v})
			}
			w := httptest.NewRecorder()
			router.ServeHTTP(w, r)
			if c.Status == http.StatusBadRequest && (w.Code != c.Status || s.params != nil) {
				t.Fatalf("入力エラー時の応答 %d、本体への引数 %v", w.Code, s.params)
			}
			if c.NotCalled {
				if s.params != nil {
					t.Fatalf("本体が呼ばれた %v", s.calls)
				}
				return
			}
			if w.Code != c.Status || !reflect.DeepEqual(s.calls, c.Calls) {
				t.Fatalf("応答と順序 %d %v、期待 %d %v", w.Code, s.calls, c.Status, c.Calls)
			}
			switch c.Status {
			case http.StatusOK:
				if w.Body.String() != "[]" || w.Result().Header.Get("Content-Type") != "application/json" {
					t.Fatalf("JSON 応答: %q %v", w.Body.String(), w.Result().Header)
				}
			case http.StatusNoContent:
				if w.Body.Len() != 0 || w.Result().Header.Get("Content-Type") != "" {
					t.Fatalf("空の応答: %q %v", w.Body.String(), w.Result().Header)
				}
			}
			if c.OperationID == "postSecure" && w.Code == http.StatusNoContent {
				var want any
				if len(body) > 0 {
					if err := json.Unmarshal(bytes.TrimPrefix(body, []byte("\ufeff")), &want); err != nil {
						t.Fatal(err)
					}
				}
				if !reflect.DeepEqual(s.body, want) {
					t.Fatalf("サービスの本文: %#v、期待 %#v", s.body, want)
				}
			}
			if c.Params != nil {
				if c.Name == "" {
					flat := map[string]any{}
					for _, group := range s.params {
						for k, v := range group.(map[string]any) {
							flat[k] = v
						}
					}
					s.params = flat
				}
				checkParams(t, s.params, exact(c.Params).(map[string]any))
			}
			if c.OverlayParams != nil {
				checkParams(t, s.overlays, exact(c.OverlayParams).(map[string]any))
			}
		})
	}
}

func checkParams(t *testing.T, got, want map[string]any) {
	t.Helper()
	a, err := json.Marshal(got)
	if err != nil {
		t.Fatal(err)
	}
	b, _ := json.Marshal(want)
	if string(a) != string(b) {
		t.Errorf("引数 %s、期待 %s", a, b)
	}
}

func TestPresetRequestValues(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	s := &recordingService{}
	router := NewHandler(s, s)
	for _, url := range []string{"/q?opt=1e999", "/q?ids=1&ids=-1e999", "/extra?ids=1,1e999", "/q?mixed=1.5", "/q?mixed=abc", "/q?mixed=1&mixed=2"} {
		w := httptest.NewRecorder()
		router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, url, nil))
		if w.Code != http.StatusBadRequest || s.params != nil {
			t.Fatalf("%s: %d %v", url, w.Code, s.calls)
		}
	}
	// 不正な UTF-8 の query は byte のまま渡す。
	router.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest(http.MethodGet, "/q?s=%ff", nil))
	query, _ := s.params["query"].(params)
	if query["s"] != "\xff" {
		t.Fatalf("不正な UTF-8 の引数: %q", query["s"])
	}
}

func TestSharedOverlayValues(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	for _, invalid := range []bool{false, true} {
		s := &recordingService{}
		s.overlays = params{}
		s.mutate = invalid
		req := httptest.NewRequest(http.MethodGet, "/shared?values=1&values=2", nil)
		req.Header.Set("X-Ten", "10")
		w := httptest.NewRecorder()
		NewHandler(s, s).ServeHTTP(w, req)
		if invalid {
			if w.Code != http.StatusBadRequest || s.params != nil {
				t.Fatalf("共有配列の不正値: %d %v", w.Code, s.calls)
			}
		} else if w.Code != http.StatusNoContent || !reflect.DeepEqual(s.calls, []string{"injected", "sharedValues"}) {
			t.Fatalf("正常な共有配列: %d %v", w.Code, s.calls)
		}
	}
}

// service と overlay の panic は、入力の誤りの応答に変換せず呼出元へ伝える。
func TestPanicPropagates(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	for _, target := range []string{"postSecure", "second"} {
		s := &recordingService{overlays: params{}, fail: target}
		r := httptest.NewRequest(http.MethodPost, "/secure/1", strings.NewReader(`{"title":"a"}`))
		r.Header.Set("X-Key", "ok")
		r.Header.Set("X-Ten", "2")
		r.Header.Set("Content-Type", "application/json")
		func() {
			defer func() {
				if got := recover(); got != target {
					t.Fatalf("%s: panic %v", target, got)
				}
			}()
			NewHandler(s, s).ServeHTTP(httptest.NewRecorder(), r)
		}()
	}
}

// 契約にない code を含め、service が返した status を変えない。
func TestServiceStatus(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	var rows []struct {
		URL, ResponseBody string
		Status            int
		Languages         []string
	}
	readCases(t, "responses.json", &rows)
	s := &recordingService{overlays: params{}}
	for _, row := range rows {
		if !slices.Contains(row.Languages, "go") {
			continue
		}
		w := httptest.NewRecorder()
		NewHandler(s, s).ServeHTTP(w, httptest.NewRequest(http.MethodGet, row.URL, nil))
		if w.Code != row.Status || w.Body.String() != row.ResponseBody {
			t.Fatalf("%s: %d %q", row.URL, w.Code, w.Body.String())
		}
	}
}

func TestRegistration(t *testing.T) {
	defer func() {
		if recover() == nil {
			t.Fatal("フックが未登録です")
		}
	}()
	NewHandler(&recordingService{}, nil)
}

// @verifies FR-102
func TestInvalidPresetBody(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	for _, body := range []string{"null", `{"title":"a"}{"title":"a"}`} {
		t.Run(body, func(t *testing.T) {
			s := &recordingService{overlays: params{}}
			r := httptest.NewRequest(http.MethodPost, "/secure/1", strings.NewReader(body))
			r.Header.Set("X-Key", "ok")
			r.Header.Set("X-Ten", "2")
			r.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			NewHandler(s, s).ServeHTTP(w, r)
			if w.Code != http.StatusBadRequest || !reflect.DeepEqual(s.calls, []string{"first", "second"}) {
				t.Fatalf("不正な本文: %d %v", w.Code, s.calls)
			}
		})
	}
}

// fixture の整数を int64 の正確な値、それ以外の数を float64 にする。
func exact(v any) any {
	switch v := v.(type) {
	case map[string]any:
		out := make(map[string]any, len(v))
		for k, x := range v {
			out[k] = exact(x)
		}
		return out
	case []any:
		out := make([]any, len(v))
		for i, x := range v {
			out[i] = exact(x)
		}
		return out
	case json.Number:
		if n, err := v.Int64(); err == nil {
			return n
		}
		n, _ := v.Float64()
		return n
	}
	return v
}
