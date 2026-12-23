// 共通設定の http（gen、16 B）で生成した Go パッケージに置き、FIXTURES に static-server を指定する。
package generated

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"
)

type observation struct {
	Name   string
	Status int
	Error  bool
}
type trace struct {
	OperationID string
	Calls       []string
	Params      map[string]any
	Provided    map[string]string
	After       []observation
	sid         string
	bodyN       int64
}
type example struct{ records map[string]*trace }

func (s example) record(r *http.Request) *trace { return s.records[r.Header.Get("X-Case")] }
func (s example) call(r *http.Request, name string, id ...string) Response {
	tr := s.record(r)
	tr.OperationID = name
	tr.Calls = append(tr.Calls, name)
	if len(id) > 0 {
		tr.Params["path"] = map[string]any{"id": id[0]}
	}
	return Response{Status: 200, Header: http.Header{"Content-Type": {"application/json"}}, Body: []byte("{}")}
}
func (s example) Me(r *http.Request, _ MeInput) Response     { return s.call(r, "me") }
func (s example) Abc(r *http.Request, _ AbcInput) Response   { return s.call(r, "abc") }
func (s example) User(r *http.Request, a UserInput) Response { return s.call(r, "user", a.PathId) }
func (s example) Item(r *http.Request, a ItemInput) Response { return s.call(r, "item", a.PathId) }
func (s example) Activate(r *http.Request, a ActivateInput) Response {
	return s.call(r, "activate", a.PathId)
}
func (s example) OutputValue(r *http.Request, a OutputValueInput) Response {
	out := s.call(r, "outputValue", a.PathId)
	switch a.PathId {
	case "forbidden":
		out.Header = http.Header{"Content-Length": {"99"}, "Transfer-Encoding": {"bad"}, "Connection": {"bad"}}
	case "newline":
		out.Header.Set("X-Test", "a\nb")
	}
	return out
}
func (s example) InputValues(r *http.Request, a InputValuesInput) Response {
	tr := s.record(r)
	q := map[string]any{"limit": a.QueryLimit}
	if a.QueryTag != nil {
		q["tag"] = *a.QueryTag
	}
	if a.QueryProto != nil {
		q["__proto__"] = *a.QueryProto
	}
	tr.Params["query"] = q
	if a.CookieLabel != nil {
		tr.Params["cookie"] = map[string]any{"label": *a.CookieLabel}
	}
	return s.call(r, "inputValues")
}
func (s example) Submit(r *http.Request, a SubmitInput) Response {
	out := s.call(r, "submit")
	s.record(r).bodyN = a.Body.N
	s.record(r).Provided = map[string]string{"session": a.Provided.Session, "tenant": a.Provided.Tenant}
	if a.Provided.Session == "handler" {
		panic("handler")
	}
	return out
}
func (s example) hooks() Hooks {
	after := func(name string) After {
		return func(r *http.Request, o *Outcome) {
			tr := s.record(r)
			tr.Calls = append(tr.Calls, name+":after")
			tr.After = append(tr.After, observation{name, o.Status, o.Error != nil})
			if name == "tenant" {
				switch tr.sid {
				case "after":
					panic("after")
				case "change":
					o.Status = 201
					o.Header.Set("X-After", "yes")
				}
			}
		}
	}
	return Hooks{
		Session: func(r *http.Request, p SessionParams) (string, *Response) {
			tr := s.record(r)
			tr.OperationID = "submit"
			tr.Calls = append(tr.Calls, "session")
			return p.CookieSid, nil
		},
		Tenant: func(r *http.Request, _ TenantParams, sid string) (string, *Response) {
			tr := s.record(r)
			tr.Calls = append(tr.Calls, "tenant")
			tr.sid = sid
			switch sid {
			case "stop":
				return "", &Response{Status: 403}
			case "before":
				panic("before")
			}
			return sid, nil
		},
		SessionAfter: after("session"), TenantAfter: after("tenant"),
	}
}

type fixture struct {
	ID, Method, URL string
	Headers         map[string]string
	Body            *string
	Chunks          []string
	Parallel        bool
	Overrides       struct {
		Go *struct {
			HasBody bool
			Reason  string
		}
	}
	Expect struct {
		trace
		Status  int
		HasBody bool
		Allow   []string
		Headers map[string]string
		Close   *bool
	}
}

func (f fixture) exchange(t *testing.T, addr string) {
	t.Helper()
	c, err := net.DialTimeout("tcp", addr, 3*time.Second)
	if err != nil {
		t.Fatal(err)
	}
	defer c.Close()
	if err = c.SetDeadline(time.Now().Add(3 * time.Second)); err != nil {
		t.Fatal(err)
	}
	// URL の正規化とリダイレクトの追従を避けるため要求行をそのまま送る。
	var wire strings.Builder
	fmt.Fprintf(&wire, "%s %s HTTP/1.1\r\nHost: localhost\r\nX-Case: %s\r\n", f.Method, f.URL, f.ID)
	for k, v := range f.Headers {
		fmt.Fprintf(&wire, "%s: %s\r\n", k, v)
	}
	switch {
	case f.Chunks != nil:
		wire.WriteString("Transfer-Encoding: chunked\r\n\r\n")
		for _, part := range f.Chunks {
			fmt.Fprintf(&wire, "%x\r\n%s\r\n", len(part), part)
		}
		wire.WriteString("0\r\n\r\n")
	case f.Body != nil:
		fmt.Fprintf(&wire, "Content-Length: %d\r\n\r\n%s", len(*f.Body), *f.Body)
	default:
		wire.WriteString("\r\n")
	}
	if _, err = io.WriteString(c, wire.String()); err != nil {
		t.Fatal(err)
	}
	reader := bufio.NewReader(c)
	res, err := http.ReadResponse(reader, &http.Request{Method: f.Method})
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	body, err := io.ReadAll(res.Body)
	if err != nil {
		t.Fatal(err)
	}
	want := f.Expect
	if override := f.Overrides.Go; override != nil {
		if f.ID != "bad-percent" || override.Reason == "" {
			t.Fatal("未定義の期待値変更")
		}
		want.HasBody = override.HasBody
	}
	if res.StatusCode != want.Status || (len(body) > 0) != want.HasBody {
		t.Errorf("応答 %d %q、期待 %d 本文あり=%v", res.StatusCode, body, want.Status, want.HasBody)
	}
	if want.Close != nil {
		if res.Close != *want.Close {
			t.Errorf("接続終了=%v", res.Close)
		}
		if *want.Close {
			if _, err := reader.ReadByte(); err != io.EOF {
				t.Errorf("接続終了時の読み取り %v", err)
			}
		}
	}
	if res.ContentLength == 99 || res.Header.Get("Connection") == "bad" || slices.Contains(res.TransferEncoding, "bad") {
		t.Error("指定禁止のヘッダーを受信")
	}
	for k, v := range want.Headers {
		if res.Header.Get(k) != v {
			t.Errorf("%s=%q、期待 %q", k, res.Header.Get(k), v)
		}
	}
	got := strings.FieldsFunc(res.Header.Get("Allow"), func(r rune) bool { return r == ',' || r == ' ' })
	slices.Sort(got)
	slices.Sort(want.Allow)
	if !slices.Equal(got, want.Allow) {
		t.Errorf("Allow=%v、期待 %v", got, want.Allow)
	}
}

func TestStaticHTTP(t *testing.T) {
	raw, err := os.ReadFile(filepath.Join(os.Getenv("FIXTURES"), "http.json"))
	if err != nil {
		t.Fatal(err)
	}
	var rows []fixture
	if err = json.Unmarshal(raw, &rows); err != nil {
		t.Fatal(err)
	}
	app := example{records: make(map[string]*trace)}
	for _, f := range rows {
		app.records[f.ID] = &trace{Params: map[string]any{}, Calls: []string{}}
	}
	srv := httptest.NewServer(NewHandler(Services{Example: app}, app.hooks()))
	t.Run("要求", func(t *testing.T) {
		for _, f := range rows {
			t.Run(f.ID, func(t *testing.T) {
				if f.Parallel {
					t.Parallel()
				}
				f.exchange(t, srv.Listener.Addr().String())
			})
		}
	})
	// 全要求の処理終了を同期してから同時実行分も含めて記録を読む。
	srv.Close()
	for _, f := range rows {
		got := app.records[f.ID]
		want := f.Expect.trace
		if slices.Contains(want.Calls, "submit") {
			payload := strings.Join(f.Chunks, "")
			if f.Body != nil {
				payload = *f.Body
			}
			var input struct{ N int64 }
			if err := json.Unmarshal([]byte(payload), &input); err != nil || got.bodyN != input.N {
				t.Errorf("%s 本文の n=%d、期待 %d、復号エラー %v", f.ID, got.bodyN, input.N, err)
			}
		}
		if f.ID == "missing-cookie" {
			// 検査で止まるためフックの記録とは独立に選択された操作を照合する。
			op := matchRoute(f.Method, f.URL, new(pathValues))
			if op == routeSubmitInput {
				got.OperationID = "submit"
			}
		}
		actual, err := json.Marshal(got.Params)
		if err != nil {
			t.Fatal(err)
		}
		expected, err := json.Marshal(want.Params)
		if err != nil {
			t.Fatal(err)
		}
		if got.OperationID != want.OperationID || !slices.Equal(got.Calls, want.Calls) || !slices.Equal(got.After, want.After) || !reflect.DeepEqual(got.Provided, want.Provided) || string(actual) != string(expected) {
			t.Errorf("%s 実行記録 %+v、期待 %+v", f.ID, *got, want)
		}
	}
}
