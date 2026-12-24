package generated

import "net/http"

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
