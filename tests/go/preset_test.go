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

func (s *recordingService) NullDefaults(_ *http.Request, i *int64, num *float64, flag *bool, text *string, ints *[]int64, texts *[]string, count *int64, session *string) Response {
	return s.record("nullDefaults", params{"query": params{"int": i, "num": num, "flag": flag, "text": text, "ints": ints, "texts": texts},
		"header": params{"X-Count": count}, "cookie": params{"session": session}})
}
