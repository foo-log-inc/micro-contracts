package generated

import (
	"encoding/json"
	"math"
	"net/http"
	"regexp"
	"strings"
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
