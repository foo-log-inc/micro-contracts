package generated

import (
	"net/http"
	"net/http/httptest"
	"slices"
	"testing"
)

func (s *recordingService) Activate(_ *http.Request, id, sid string, body Post) (ActivateResult, error) {
	s.body = body.Title
	s.record("activate", params{"path": params{"id": id}, "cookie": params{"sid": sid}})
	return Activate204{}, nil
}
func (s *recordingService) Posts(_ *http.Request, id string, limit int64) (PostsResponse, error) {
	s.record("posts", params{"path": params{"id": id}, "query": params{"limit": limit}})
	return PostsResponse{}, nil
}
func (s *recordingService) MyTab(_ *http.Request, tab, sid string) (MyTabResult, error) {
	s.record("myTab", params{"path": params{"tab": tab}, "cookie": params{"sid": sid}})
	return MyTab204{}, nil
}
func (s *recordingService) AdminPage(_ *http.Request, page, sid string) (AdminPageResult, error) {
	s.record("adminPage", params{"path": params{"page": page}, "cookie": params{"sid": sid}})
	return AdminPage204{}, nil
}

// @verifies FR-104
// 前処理の error は、Respond の応答か本文の無い 500 にする。
func TestHookFailure(t *testing.T) {
	for _, c := range []struct {
		sid, body string
		status    int
	}{{"fail", "", http.StatusInternalServerError}, {"respond", "r", http.StatusConflict}} {
		s := &recordingService{overlays: params{}}
		r := httptest.NewRequest(http.MethodGet, "/users/me/a", nil)
		r.AddCookie(&http.Cookie{Name: "sid", Value: c.sid})
		w := httptest.NewRecorder()
		NewHandler(s, s).ServeHTTP(w, r)
		if w.Code != c.status || w.Body.String() != c.body || slices.Contains(s.calls, "myTab") {
			t.Fatalf("%s: %d %q %v", c.sid, w.Code, w.Body.String(), s.calls)
		}
	}
}
