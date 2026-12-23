// 生成した Go パッケージに置き、FIXTURES に共通入力のディレクトリを指定して go test を実行する。
package generated

import (
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

type recordingService struct {
	calls    []string
	params   map[string]any
	overlays map[string]any
}

func (s *recordingService) Invoke(_ *http.Request, id string, params map[string]any, _ any) Response {
	s.calls = append(s.calls, id)
	s.params = params
	if id == "posts" {
		return Response{Status: 200, MediaType: "application/json", Body: []byte("[]")}
	}
	return Response{Status: 204}
}

func (s *recordingService) handlers() map[string]Overlay {
	handlers := map[string]Overlay{}
	for _, name := range []string{"first", "second", "injected", "session", "tenant"} {
		handlers[name] = func(_ *http.Request, params map[string]any) *Response {
			s.calls = append(s.calls, name)
			s.overlays[name] = params
			header, _ := params["header"].(map[string]any)
			cookie, _ := params["cookie"].(map[string]any)
			if name == "first" && header["X-Key"] == "deny" || name == "session" && cookie["sid"] == "deny" {
				return &Response{Status: 401}
			}
			if name == "second" && header["X-Ten"] == int64(9) {
				return &Response{Status: 403}
			}
			return nil
		}
	}
	return handlers
}

func readCases(t *testing.T, name string, dst any) {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), name))
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(data, dst); err != nil {
		t.Fatal(err)
	}
}

func TestHTTP(t *testing.T) {
	var cases []struct {
		Name, Method, URL, Body, OperationID string
		Headers, Cookie                      map[string]string
		Status                               int
		Calls                                []string
		Params, OverlayParams                map[string]any
		NotCalled                            bool
	}
	readCases(t, "http.json", &cases)
	s := &recordingService{}
	router := NewHandler(s, s.handlers())
	for _, c := range cases {
		t.Run(c.OperationID+" "+c.Method+" "+c.URL+" "+c.Name, func(t *testing.T) {
			*s = recordingService{calls: []string{}, overlays: map[string]any{}}
			r := httptest.NewRequest(c.Method, c.URL, strings.NewReader(c.Body))
			if c.Name == "" && c.Body != "" {
				r.Header.Set("Content-Type", "application/json")
			}
			for k, v := range c.Headers {
				r.Header.Set(k, v)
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
				checkParams(t, s.params, c.Params)
			}
			if c.OverlayParams != nil {
				checkParams(t, s.overlays, c.OverlayParams)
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

func TestRegistration(t *testing.T) {
	if _, err := os.Stat(filepath.Join(os.Getenv("FIXTURES"), "registration.json")); os.IsNotExist(err) {
		t.Skip("登録試験のない入力セット")
	}
	var cases []struct{ Missing string }
	readCases(t, "registration.json", &cases)
	for _, c := range cases {
		t.Run(c.Missing, func(t *testing.T) {
			s := &recordingService{}
			handlers := s.handlers()
			delete(handlers, c.Missing)
			defer func() {
				message, _ := recover().(string)
				if !strings.Contains(message, c.Missing) {
					t.Errorf("未登録の検出に失敗 %q", message)
				}
			}()
			NewHandler(s, handlers)
		})
	}
}

func TestPresetRequestValues(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	s := &recordingService{}
	router := NewHandler(s, s.handlers())
	for _, url := range []string{"/q?opt=1e999", "/q?ids=1&ids=-1e999", "/extra?ids=1,1e999"} {
		w := httptest.NewRecorder()
		router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, url, nil))
		if w.Code != http.StatusBadRequest || len(s.calls) != 0 {
			t.Fatalf("%s: %d %v", url, w.Code, s.calls)
		}
	}

	values := []any{int64(1)}
	params := map[string]any{"query": map[string]any{"ids": values}}
	if err := ValidateRequest("q", params, nil, ""); err != nil || values[0] != int64(1) {
		t.Fatalf("整数の検査と元の値の保持: %v %v", err, values)
	}
	params["extra"] = values
	delete(params, "query")
	for _, invalid := range []any{math.NaN(), []byte{1}} {
		values[0] = invalid
		err := ValidateRequest("q", params, nil, "")
		if err == nil {
			t.Fatalf("未検査欄に %T を受理した", invalid)
		}
		if got := validateRequest("q", params, nil, "", true, true); got == nil || got.Error() != err.Error() {
			t.Fatalf("フック共有値の違反: %v、公開関数: %v", got, err)
		}
	}
}

func TestSharedOverlayValues(t *testing.T) {
	if filepath.Base(filepath.Clean(os.Getenv("FIXTURES"))) != "preset" {
		t.Skip("preset 専用の入力")
	}
	for _, invalid := range []bool{false, true} {
		s := &recordingService{}
		handlers := s.handlers()
		handlers["injected"] = func(_ *http.Request, params map[string]any) *Response {
			if invalid {
				params["query"].(map[string]any)["values"].([]any)[0] = math.NaN()
			}
			return nil
		}
		req := httptest.NewRequest(http.MethodGet, "/shared?values=1&values=2", nil)
		req.Header.Set("X-Ten", "10")
		w := httptest.NewRecorder()
		NewHandler(s, handlers).ServeHTTP(w, req)
		if invalid {
			if w.Code != http.StatusBadRequest || len(s.calls) != 0 {
				t.Fatalf("共有配列の不正値: %d %v", w.Code, s.calls)
			}
		} else if w.Code != http.StatusNoContent || !reflect.DeepEqual(s.calls, []string{"sharedValues"}) {
			t.Fatalf("正常な共有配列: %d %v", w.Code, s.calls)
		}
	}
}
