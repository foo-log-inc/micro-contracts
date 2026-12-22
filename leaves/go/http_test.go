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
	var body any
	if ok, err := in.jsonBody(&body); !ok || err != nil || body != nil {
		t.Fatalf("null: %v %v %v", ok, err, body)
	}
	if ok, err := in.jsonBody(&body); ok || err != nil {
		t.Fatalf("空の本文: %v %v", ok, err)
	}
	in.request = httptest.NewRequest("POST", "/", strings.NewReader("{}{}"))
	if _, err := in.jsonBody(&body); err == nil {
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
