package generated

import (
	"net/http"

	"user/types/field2"
)

func (s *recordingService) Activate(_ *http.Request, id, sid string, body field2.Self) Response {
	s.body = body.Title
	return s.record("activate", params{"path": params{"id": id}, "cookie": params{"sid": sid}})
}
