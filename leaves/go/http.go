package generated

import (
	"bytes"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf8"
)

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

func nonFinite(n float64) bool {
	return math.IsInf(n, 0) || math.IsNaN(n)
}

func integerInput(v any) (int64, bool) {
	switch n := v.(type) {
	case int64:
		return n, true
	case float64:
		i := int64(n)
		return i, float64(i) == n
	}
	return 0, false
}

func numberInput(v any) (float64, bool) {
	if i, ok := v.(int64); ok {
		return float64(i), true
	}
	n, ok := v.(float64)
	return n, ok && !nonFinite(n)
}

func bodyNumber(v any) (float64, bool) {
	n, ok := v.(json.Number)
	if !ok {
		return 0, false
	}
	f, err := n.Float64()
	return f, err == nil
}

func bodyInteger(v any) (int64, bool) {
	n, ok := v.(json.Number)
	if !ok {
		return 0, false
	}
	if !strings.ContainsAny(string(n), ".eE") {
		i, err := n.Int64()
		return i, err == nil
	}
	f, err := n.Float64()
	if err != nil || math.Abs(f) > 1<<53-1 {
		return 0, false
	}
	return integerInput(f)
}

// @implements FR-104, FR-124
// jsonWriter は、生成した書き出しの関数が応答の本文を直に書く先。有限でない数を書くと bad になる。
type jsonWriter struct {
	b   []byte
	bad bool
}

func (w *jsonWriter) Byte(c byte)  { w.b = append(w.b, c) }
func (w *jsonWriter) Raw(s string) { w.b = append(w.b, s...) }
func (w *jsonWriter) Bool(v bool)  { w.b = strconv.AppendBool(w.b, v) }
func (w *jsonWriter) Int(v int64)  { w.b = strconv.AppendInt(w.b, v, 10) }

func (w *jsonWriter) Number(f float64) {
	if math.IsInf(f, 0) || math.IsNaN(f) {
		w.bad = true
		return
	}
	format := byte('f')
	if abs := math.Abs(f); abs != 0 && (abs < 1e-6 || abs >= 1e21) {
		format = 'e'
	}
	start := len(w.b)
	w.b = strconv.AppendFloat(w.b, f, format, -1, 64)
	if format == 'e' {
		// e-07 を e-7 にする。
		n := len(w.b) - start
		if n >= 4 && w.b[len(w.b)-4] == 'e' && w.b[len(w.b)-3] == '-' && w.b[len(w.b)-2] == '0' {
			w.b[len(w.b)-2] = w.b[len(w.b)-1]
			w.b = w.b[:len(w.b)-1]
		}
	}
}

// String は、" と \ と U+0000〜U+001F だけを逃がす。不正な UTF-8 は U+FFFD にする。
func (w *jsonWriter) String(s string) {
	const hex = "0123456789abcdef"
	w.b = append(w.b, '"')
	start := 0
	for i := 0; i < len(s); {
		c := s[i]
		if c < utf8.RuneSelf {
			if c >= 0x20 && c != '"' && c != '\\' {
				i++
				continue
			}
			w.b = append(w.b, s[start:i]...)
			switch c {
			case '"', '\\':
				w.b = append(w.b, '\\', c)
			case '\b':
				w.b = append(w.b, '\\', 'b')
			case '\f':
				w.b = append(w.b, '\\', 'f')
			case '\n':
				w.b = append(w.b, '\\', 'n')
			case '\r':
				w.b = append(w.b, '\\', 'r')
			case '\t':
				w.b = append(w.b, '\\', 't')
			default:
				w.b = append(w.b, '\\', 'u', '0', '0', hex[c>>4], hex[c&0xf])
			}
			i++
			start = i
			continue
		}
		r, size := utf8.DecodeRuneInString(s[i:])
		if r == utf8.RuneError && size == 1 {
			w.b = append(w.b, s[start:i]...)
			w.b = append(w.b, "�"...)
			i += size
			start = i
			continue
		}
		i += size
	}
	w.b = append(w.b, s[start:]...)
	w.b = append(w.b, '"')
}

// Any は、型の無い値を書く。encoding/json の HTML の逃がしは使わない。
func (w *jsonWriter) Any(v any) {
	var buf bytes.Buffer
	encoder := json.NewEncoder(&buf)
	encoder.SetEscapeHTML(false)
	if encoder.Encode(v) != nil {
		w.bad = true
		return
	}
	w.b = append(w.b, bytes.TrimRight(buf.Bytes(), "\n")...)
}

func writeJSON(w http.ResponseWriter, status int, contentType string, out *jsonWriter) {
	if out.bad {
		w.WriteHeader(http.StatusInternalServerError)
		return
	}
	writeResponse(w, Response{Status: status, MediaType: contentType, Body: out.b})
}

// writeResponse は Response を書く。送れない status は 500 にする（WriteHeader は 100〜999 の外で panic する）。
func writeResponse(w http.ResponseWriter, response Response) {
	if response.Status < 100 || response.Status > 599 {
		w.WriteHeader(http.StatusInternalServerError)
		return
	}
	header := w.Header()
	for name, values := range response.Header {
		header[http.CanonicalHeaderKey(name)] = values
	}
	if len(response.Body) > 0 && response.MediaType != "" {
		header.Set("Content-Type", response.MediaType)
	}
	w.WriteHeader(response.Status)
	if len(response.Body) > 0 {
		_, _ = w.Write(response.Body)
	}
}

// writeFailure は、Respond の応答を書き、ほかの失敗を本文も詳細も無い 500 にする。
func writeFailure(w http.ResponseWriter, err error) {
	var respond *Respond
	if errors.As(err, &respond) {
		writeResponse(w, respond.Response)
		return
	}
	w.WriteHeader(http.StatusInternalServerError)
}
