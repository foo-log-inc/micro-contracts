// 共通設定の integer（gen-integer、32 B）で生成した Go パッケージに置き、FIXTURES に static-server を指定する。
// 通常の bodyLimit=16 の試験では最大長の整数が 413 になるため分ける。
package generated

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

type integerService struct {
	ExampleService
	calls []int64
}

func (s *integerService) InputValues(_ *http.Request, args InputValuesInput) Response {
	s.calls = append(s.calls, args.QueryLimit)
	return Response{Status: 200}
}

func (s *integerService) Submit(_ *http.Request, args SubmitInput) Response {
	s.calls = append(s.calls, args.Body.N)
	return Response{Status: 200}
}

func checkInteger(t *testing.T, raw string, body bool, want *string) {
	t.Helper()
	service := &integerService{}
	after := func(*http.Request, *Outcome) {}
	hooks := Hooks{
		Session: func(_ *http.Request, p SessionParams) (string, *Response) { return p.CookieSid, nil },
		Tenant: func(_ *http.Request, _ TenantParams, sid string) (string, *Response) { return sid, nil },
		SessionAfter: after,
		TenantAfter: after,
	}
	server := httptest.NewServer(NewHandler(Services{Example: service}, hooks))
	method, path, payload := "GET", "/input?limit="+url.QueryEscape(raw), ""
	if body {
		method, path, payload = "POST", "/submit", `{"n":`+raw+`}`
	}
	req, err := http.NewRequest(method, server.URL+path, strings.NewReader(payload))
	if err != nil {
		server.Close()
		t.Fatal(err)
	}
	if body {
		req.Header.Set("Content-Type", "application/json")
		req.AddCookie(&http.Cookie{Name: "sid", Value: "integer"})
	}
	resp, err := server.Client().Do(req)
	if err != nil {
		server.Close()
		t.Fatal(err)
	}
	_, err = io.Copy(io.Discard, resp.Body)
	resp.Body.Close()
	server.Close()
	if err != nil {
		t.Fatal(err)
	}
	if want == nil {
		if resp.StatusCode != 400 || len(service.calls) != 0 {
			t.Fatalf("範囲外で応答 %d、呼出 %v", resp.StatusCode, service.calls)
		}
		return
	}
	if resp.StatusCode != 200 || len(service.calls) != 1 || strconv.FormatInt(service.calls[0], 10) != *want {
		t.Fatalf("応答 %d、呼出 %v、期待 %s", resp.StatusCode, service.calls, *want)
	}
}

func TestTypedInteger(t *testing.T) {
	data, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), "..", "context", "coercion.json"))
	if err != nil {
		t.Fatal(err)
	}
	var rows []struct {
		In               json.RawMessage
		TypedInt64       json.RawMessage
		TypedSafeInteger json.RawMessage
	}
	if err := json.Unmarshal(data, &rows); err != nil {
		t.Fatal(err)
	}
	var counts [2]int
	for _, row := range rows {
		for i, expected := range []json.RawMessage{row.TypedInt64, row.TypedSafeInteger} {
			if expected == nil {
				continue
			}
			counts[i]++
			var raw string
			var want *string
			if err := json.Unmarshal(row.In, &raw); err != nil {
				t.Fatal(err)
			}
			if err := json.Unmarshal(expected, &want); err != nil {
				t.Fatal(err)
			}
			t.Run([]string{"query/", "body/"}[i]+raw, func(t *testing.T) {
				checkInteger(t, raw, i == 1, want)
			})
		}
	}
	if counts[0] == 0 || counts[1] == 0 {
		t.Fatalf("整数境界の入力が不足しています。引数 %d 件、本文 %d 件", counts[0], counts[1])
	}
}
