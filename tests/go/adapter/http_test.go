// static-server の契約を server: static、handler: adapter で生成したパッケージに置く。
package generated

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

type originalService struct {
	value any
}

func (s *originalService) Invoke(_ *http.Request, _ string, params map[string]any, _ any) Response {
	s.value = params["query"].(map[string]any)["limit"]
	return Response{Status: 200}
}

func TestAdapterNumber(t *testing.T) {
	for _, tc := range []struct {
		raw  string
		want any
	}{
		{"42", int64(42)},
		{"4.2e1", float64(42)},
		{"1e30", float64(1e30)},
	} {
		t.Run(tc.raw, func(t *testing.T) {
			service := &originalService{}
			r := httptest.NewRequest("GET", "/input?limit="+tc.raw, nil)
			w := httptest.NewRecorder()
			NewHandler(service, Hooks{}).ServeHTTP(w, r)
			if w.Code != 200 || service.value != tc.want {
				t.Fatalf("応答 %d、旧サービスの値 %T(%v)、期待 %T(%v)", w.Code, service.value, service.value, tc.want, tc.want)
			}
		})
	}
}
