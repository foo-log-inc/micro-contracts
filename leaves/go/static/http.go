// net/http と生成された操作の間で、要求ごとの状態だけを扱う。
package generated

import (
	"io"
	"net/http"
	"net/url"
	"strings"
)

// Field は省略、明示的な null、ゼロ値を区別する。
type Field[T any] struct {
	Present bool

	Value *T
}

type Response struct {
	MediaType string
	Status    int
	Header    http.Header
	Body      []byte
}

// Outcome は後処理に公開する応答の情報。Error はクライアントへ送らない。
type Outcome struct {
	Status int
	Header http.Header
	Error  any
}

type requestInput struct {
	request  *http.Request
	query    url.Values
	consumed bool
	failure  any
}

// overlay と本処理でクエリの解析結果を共有する。
func (in *requestInput) values(location, name string) []string {
	r := in.request
	switch location {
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

// 既知の長さとストリームの両方で本文の上限を守る。
func (in *requestInput) readBody(limit int64) ([]byte, int) {
	r := in.request
	if r.Body == nil || r.Body == http.NoBody {
		return nil, 0
	}
	if limit > 0 && r.ContentLength > limit {
		return nil, http.StatusRequestEntityTooLarge
	}
	reader := r.Body
	if limit > 0 {
		reader = http.MaxBytesReader(nil, reader, limit)
	}
	data, err := io.ReadAll(reader)
	if _, exceeded := err.(*http.MaxBytesError); exceeded {
		return nil, http.StatusRequestEntityTooLarge
	}
	if err != nil {
		return nil, http.StatusBadRequest
	}
	in.consumed = true
	return data, 0
}

type After func(*http.Request, *Outcome)

// 続行した段の defer から呼ぶ。後処理自身の panic も次の段に引き継ぐ。
func (in *requestInput) finish(out *Response, after After) {
	if cause := recover(); cause != nil {
		in.failure = cause
		*out = Response{Status: http.StatusInternalServerError}
	}
	if out.Header == nil {
		out.Header = make(http.Header)
	}
	state := Outcome{Status: out.Status, Header: out.Header, Error: in.failure}
	after(in.request, &state)
	out.Status, out.Header = state.Status, state.Header
	if in.failure != nil {
		out.Status = http.StatusInternalServerError
	}
}

func (in *requestInput) write(w http.ResponseWriter, out Response) {
	r := in.request
	if !in.consumed && r.Body != nil && r.Body != http.NoBody && r.ProtoMajor == 1 {
		w.Header().Set("Connection", "close")
	}
	for name, values := range out.Header {
		if strings.ContainsAny(name, "\r\n") {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		for _, value := range values {
			if strings.ContainsAny(value, "\r\n") {
				w.WriteHeader(http.StatusInternalServerError)
				return
			}
		}
	}
	for name, values := range out.Header {
		switch http.CanonicalHeaderKey(name) {
		case "Content-Length", "Transfer-Encoding", "Connection":
			continue
		}
		for _, value := range values {
			w.Header().Add(name, value)
		}
	}
	if out.MediaType != "" && len(out.Body) > 0 {
		w.Header().Set("Content-Type", out.MediaType)
	}
	w.WriteHeader(out.Status)
	if r.Method != http.MethodHead && len(out.Body) > 0 {
		_, _ = w.Write(out.Body)
	}
}

// 固定部分を生の区間で比較し、引数だけを復号する。
func capture(raw, prefix, suffix string) (string, bool) {
	if len(raw) <= len(prefix)+len(suffix) || !strings.HasPrefix(raw, prefix) || !strings.HasSuffix(raw, suffix) {
		return "", false
	}
	value, err := url.PathUnescape(raw[len(prefix) : len(raw)-len(suffix)])
	return value, err == nil
}

func putParam(params map[string]any, location, name string, value any) {
	group, ok := params[location].(map[string]any)
	if !ok {
		group = map[string]any{}
		params[location] = group
	}
	group[name] = value
}

// 型は契約の検査後に復元する。JSON の数値と整数の表現を合わせる。
func scalar[T any](v any) T {
	if v == nil {
		var zero T
		return zero
	}
	if n, ok := v.(T); ok {
		return n
	}
	switch x := v.(type) {
	case int64:
		return any(float64(x)).(T)
	case float64:
		return any(int64(x)).(T)
	}
	return v.(T)
}

func required[T any](params map[string]any, location, name string) T {
	return scalar[T](params[location].(map[string]any)[name])
}

func list[T any](v any) []T {
	items := v.([]any)
	values := make([]T, len(items))
	for i, x := range items {
		values[i] = scalar[T](x)
	}
	return values
}

func requiredList[T any](params map[string]any, location, name string) []T {
	return list[T](params[location].(map[string]any)[name])
}

func decoded(raw string) string {
	text, _ := url.PathUnescape(raw)
	return text
}

func optional[T any](params map[string]any, location, name string) Field[T] {
	group, _ := params[location].(map[string]any)
	v, ok := group[name]
	f := Field[T]{Present: ok}
	if v != nil {
		value := scalar[T](v)
		f.Value = &value
	}
	return f
}
func pointer[T any](params map[string]any, location, name string) *T {
	return optional[T](params, location, name).Value
}
func optionalList[T any](params map[string]any, location, name string) Field[[]T] {
	group, _ := params[location].(map[string]any)
	v, ok := group[name]
	f := Field[[]T]{Present: ok}
	if v != nil {
		value := list[T](v)
		f.Value = &value
	}
	return f
}
func pointerList[T any](params map[string]any, location, name string) *[]T {
	return optionalList[T](params, location, name).Value
}
