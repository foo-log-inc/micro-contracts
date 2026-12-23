package generated

import (
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
)

func TestRequestInput(t *testing.T) {
	r := httptest.NewRequest("POST", "/items/1:activate?q=&q=2", strings.NewReader("null"))
	r.SetPathValue("id", "1")
	r.AddCookie(&http.Cookie{Name: "sid", Value: "ok"})
	r.Header.Set("X-Tenant", "2")
	in := requestInput{request: r}
	for _, tc := range []struct {
		location, name string
		want           []string
	}{
		{"path", "id", []string{"1"}},
		{"query", "q", []string{"", "2"}},
		{"query", "limit", nil},
		{"cookie", "sid", []string{"ok"}},
		{"header", "x-tenant", []string{"2"}},
	} {
		if got := in.values(tc.location, tc.name); !reflect.DeepEqual(got, tc.want) {
			t.Errorf("%s %s: %q", tc.location, tc.name, got)
		}
	}
	r.Header.Set("Content-Type", "application/json; charset=utf-8")
	if body, media, err := in.body(); media != "application/json" || err != nil || body != nil {
		t.Fatalf("null: %v %v %v", media, err, body)
	}
	if _, media, err := in.body(); media != "" || err != nil {
		t.Fatalf("空の本文: %v %v", media, err)
	}
	in.request = httptest.NewRequest("POST", "/", strings.NewReader("{}{}"))
	in.request.Header.Set("Content-Type", "application/json")
	if _, _, err := in.body(); err == nil {
		t.Fatal("複数の JSON 値を受理した")
	}
}

func TestWriteResponse(t *testing.T) {
	for status, body := range map[int]string{200: "[]", 204: ""} {
		w := httptest.NewRecorder()
		err := writeResponse(w, status, "application/json", []byte(body))
		if err != nil || w.Code != status || w.Body.String() != body ||
			(w.Header().Get("Content-Type") == "application/json") != (status == 200) {
			t.Errorf("%d: %v %v", status, w, err)
		}
	}
}

func TestBodyMediaType(t *testing.T) {
	for _, tc := range []struct {
		header, media string
		want          any
	}{
		{"", "application/octet-stream", []byte("123")},
		{"text/plain; charset=utf-8", "text/plain", "123"},
		{"application/problem+json", "application/problem+json", float64(123)},
	} {
		r := httptest.NewRequest("POST", "/", strings.NewReader("123"))
		r.Header.Set("Content-Type", tc.header)
		in := requestInput{request: r}
		body, media, err := in.body()
		if err != nil || media != tc.media || !reflect.DeepEqual(body, tc.want) {
			t.Errorf("%s: %v %s %v", tc.header, body, media, err)
		}
	}
}
