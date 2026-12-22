package generated

import (
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"regexp"
)

// 同じ要求の overlay と操作の間で query の解析結果を共有する。
type requestInput struct {
	request *http.Request
	query   url.Values
}

// 欠落は nil、明示された空文字列は []string{""} として渡す。
func (in *requestInput) values(location, name string) []string {
	r := in.request
	switch location {
	case "path":
		return []string{r.PathValue(name)}
	case "query":
		if in.query == nil {
			in.query = r.URL.Query()
		}
		return in.query[name]
	case "header":
		return r.Header.Values(name)
	case "cookie":
		if cookie, err := r.Cookie(name); err == nil {
			return []string{cookie.Value}
		}
	}
	return nil
}

// overlay の実行後に呼ぶ。本文の欠落と JSON の null を区別する。
func (in *requestInput) jsonBody(dst any) (bool, error) {
	if in.request.Body == nil || in.request.Body == http.NoBody {
		return false, nil
	}
	data, err := io.ReadAll(in.request.Body)
	if err != nil || len(data) == 0 {
		return false, err
	}
	return true, json.Unmarshal(data, dst)
}

// 本文なしの応答には Content-Type を付けない。
func writeResponse(w http.ResponseWriter, status int, mediaType string, body []byte) error {
	if len(body) != 0 {
		w.Header().Set("Content-Type", mediaType)
	}
	w.WriteHeader(status)
	if len(body) == 0 {
		return nil
	}
	_, err := w.Write(body)
	return err
}

// 競合群と複合 segment だけを共通の優先順で照合する。
type pathMatcher func(*http.Request) http.Handler

func compilePath(method, pattern string, handler http.Handler, names ...string) pathMatcher {
	re := regexp.MustCompile(pattern)
	return func(r *http.Request) http.Handler {
		if r.Method != method && !(r.Method == "HEAD" && method == "GET") {
			return nil
		}
		values := re.FindStringSubmatch(r.URL.Path)
		if values == nil {
			return nil
		}
		for i, name := range names {
			r.SetPathValue(name, values[i+1])
		}
		return handler
	}
}
