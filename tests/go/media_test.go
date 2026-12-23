// tests/conformance/go-media.ts が描画した Go パッケージで実行する。
package generated

import (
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
		{"", []byte("123")},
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
			NewHandler(s, nil).ServeHTTP(w, r)
			if w.Code != http.StatusNoContent || !reflect.DeepEqual(s.body, tc.want) {
				t.Fatalf("%q: %d %T(%v)、期待 %T(%v)", tc.header, w.Code, s.body, s.body, tc.want, tc.want)
			}
		})
	}
}
