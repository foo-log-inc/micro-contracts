// tests/conformance/go-media.ts が描画した Go パッケージで実行する。
package generated

import (
	"media/types/field0"
	"media/types/field1"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
)

type mediaService struct{ body any }

func (s *mediaService) Receive(_ *http.Request, body any) Response {
	s.body = body
	return Response{Status: http.StatusNoContent}
}

func TestBodyMediaType(t *testing.T) {
	for _, tc := range []struct {
		header string
		want   any
	}{
		{"application/json", float64(123)},
		{"application/json; charset=utf-8", float64(123)},
		{"Application/JSON", float64(123)},
		{"Application/Other", nil},
		{"image/png", nil},
		{"", nil},
		{"text/plain; charset=utf-8", "123"},
		{"application/problem+json", float64(123)},
	} {
		t.Run("Content-Type="+tc.header, func(t *testing.T) {
			s := &mediaService{}
			r := httptest.NewRequest(http.MethodPost, "/media", strings.NewReader("123"))
			if tc.header != "" {
				r.Header.Set("Content-Type", tc.header)
			}
			w := httptest.NewRecorder()
			NewHandler(s, s).ServeHTTP(w, r)
			expected := http.StatusNoContent
			if tc.want == nil {
				expected = http.StatusUnsupportedMediaType
				if tc.header == "" {
					expected = http.StatusBadRequest
				}
			}
			if w.Code != expected || !reflect.DeepEqual(s.body, tc.want) {
				t.Fatalf("%q: %d %T(%v)、期待 %T(%v)", tc.header, w.Code, s.body, s.body, tc.want, tc.want)
			}
		})
	}
}

func (s *mediaService) Create(_ *http.Request, body field0.Self) Response {
	s.body = body
	return Response{Status: http.StatusNoContent}
}

func TestDirectBody(t *testing.T) {
	const base = `{"name":"a","count":1,"ratio":0.5`
	for _, tc := range []struct {
		data   string
		fast   bool
		status int
	}{
		{base + "}", true, 0},
		{base + "} \n", true, 0},
		{base + `,"count":2}`, false, 0},
		{base + `,"other":true}`, false, 0},
		{base + `,"NAME":"b"}`, false, 0},
		{base + `,"other":[{"n":1e999}]}`, false, 400},
		{strings.Replace(base+"}", "0.5", "1e999", 1), false, 400},
		{strings.Replace(base+"}", ":1,", ":1.0,", 1), false, 0},
		{strings.Replace(base+"}", ":1,", ":4.2e1,", 1), false, 0},
		{strings.Replace(base+"}", ":1,", ":-1,", 1), false, 400},
		{strings.Replace(base+"}", `"a"`, `""`, 1), false, 400},
		{strings.Replace(base+"}", `"a"`, "null", 1), false, 400},
		{strings.Replace(base+"}", `"a"`, "\"\xff\"", 1), false, 0},
		{base + "}x", false, 400},
		{base + "}\v", false, 400},
		{`{"name":"a"}`, false, 400},
	} {
		data := []byte(tc.data)
		got, ok := fastCreate(data)
		want, status := decodeCreate(data)
		if ok != tc.fast || status != tc.status || ok && !reflect.DeepEqual(got, want) {
			t.Errorf("%q: 直接復号 %t %#v、通常復号 %d %#v", data, ok, got, status, want)
		}
	}
}

func (s *mediaService) Edit(_ *http.Request, list []int64) *Response {
	list[0] = -1
	return nil
}

func (s *mediaService) Save(_ *http.Request, list []int64) Response {
	s.body = list
	return Response{Status: http.StatusNoContent}
}

func TestSharedConstraint(t *testing.T) {
	s := &mediaService{}
	w := httptest.NewRecorder()
	NewHandler(s, s).ServeHTTP(w, httptest.NewRequest(http.MethodGet, "/save?list=1", nil))
	if w.Code != http.StatusBadRequest || s.body != nil {
		t.Fatal(w.Code, s.body)
	}
}

func (s *mediaService) Opaque(r *http.Request, body any) Response {
	return s.Receive(r, body)
}

func TestOpaqueJSON(t *testing.T) {
	s := &mediaService{}
	r := httptest.NewRequest(http.MethodPost, "/opaque", strings.NewReader("123"))
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	NewHandler(s, s).ServeHTTP(w, r)
	if w.Code != http.StatusNoContent || s.body != float64(123) {
		t.Fatal(w.Code, s.body)
	}
}

func (s *mediaService) Numbers(_ *http.Request, body field1.Self) Response {
	s.body = body
	return Response{Status: http.StatusNoContent}
}

func TestNumberConstraints(t *testing.T) {
	for _, kind := range []struct{ prefix, valid, invalid string }{
		{"integer", "2", "3"},
		{"number", "0.5", "0.75"},
	} {
		for _, constraint := range []string{"Enum", "Const", "Step", "Either", "Not"} {
			t.Run(kind.prefix+constraint, func(t *testing.T) {
				for _, tc := range []struct {
					value  string
					status int
				}{{kind.valid, 0}, {kind.invalid, 400}} {
					body := `{"` + kind.prefix + constraint + `":` + tc.value + `}`
					if _, status := decodeNumbers([]byte(body)); status != tc.status {
						t.Errorf("%s: 結果 %d、期待値 %d", body, status, tc.status)
					}
				}
			})
		}
	}
}
