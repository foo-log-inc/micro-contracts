package generated

import (
	"net/http"
	"reflect"

	"user/types/field6"
)

func (s *recordingService) PostSecure(_ *http.Request, id string, body *field6.Self) Response {
	if body != nil {
		s.body = fixtureValue(reflect.ValueOf(*body))
	}
	return s.record("postSecure", params{"path": params{"id": id}})
}
