package generated

import (
	"net/http"
	"reflect"
	"strconv"
)

func (s *recordingService) PostSecure(_ *http.Request, id string, body *Post) error {
	if body != nil {
		s.body = fixtureValue(reflect.ValueOf(*body))
	}
	s.record("postSecure", params{"path": params{"id": id}})
	return nil
}

func (s *recordingService) NullDefaults(_ *http.Request, i *int64, num *float64, flag *bool, text *string, ints *[]int64, texts *[]string, count *int64, session *string) error {
	s.record("nullDefaults", params{"query": params{"int": i, "num": num, "flag": flag, "text": text, "ints": ints, "texts": texts},
		"header": params{"X-Count": count}, "cookie": params{"session": session}})
	return nil
}

// responses.json の kind ごとの戻り値。契約に無い status は Respond で返す。
func kindValue(kind string) any {
	switch kind {
	case "object":
		return map[string]any{"a": 1}
	case "string":
		return "x"
	}
	return nil
}
func (s *recordingService) Created(_ *http.Request, kind string) (CreatedResult, error) {
	switch kind {
	case "202":
		return Created202{}, nil
	case "299":
		return nil, &Respond{Response: Response{Status: 299, MediaType: "application/json", Body: []byte("null")}}
	}
	return Created201{Body: kindValue(kind)}, nil
}
func (s *recordingService) Found(_ *http.Request, kind string) (any, error) {
	if kind == "response" {
		return nil, &Respond{Response: Response{Status: 202, Body: []byte("direct")}}
	}
	if status, err := strconv.Atoi(kind); err == nil {
		return nil, &Respond{Response: Response{Status: status, MediaType: "application/json", Body: []byte("null")}}
	}
	return kindValue(kind), nil
}
