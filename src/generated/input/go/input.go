package input

import (
	"context"
	"encoding/json"
	"input/inputvalue"
	w "input/ssotcheck"
	"input/textinput"
	"math"
	"mime"
	"strconv"
)

func Wire(value any) (w.WireValue, bool) {
	switch v := value.(type) {
	case string:
		return w.WireStr(v), true
	case bool:
		return w.WireBool(v), true
	case int:
		return w.WireInt(int64(v)), true
	case int64:
		return w.WireInt(v), true
	case json.Number:
		if i, err := v.Int64(); err == nil {
			return w.WireInt(i), true
		}
		n, err := v.Float64()
		return w.WireFloat(n), err == nil
	case float64:
		return w.WireFloat(v), true
	case []string:
		items := make([]w.WireValue, len(v))
		for i, s := range v {
			items[i] = w.WireStr(s)
		}
		return w.WireListOf(items), true
	case []any:
		items := make([]w.WireValue, len(v))
		for i, x := range v {
			item, ok := Wire(x)
			if !ok {
				return w.WireNull(), false
			}
			items[i] = item
		}
		return w.WireListOf(items), true
	case map[string]any:
		fields := make([]w.WireField, 0, len(v))
		for k, x := range v {
			item, ok := Wire(x)
			if !ok {
				return w.WireNull(), false
			}
			fields = append(fields, w.WireField{Key: k, Val: item})
		}
		return w.WireRowOf(fields), true
	}
	return w.WireNull(), true
}

func Unwrap(v w.WireValue) any {
	switch v.WireType() {
	case "string":
		return *v.StringOrNil()
	case "boolean":
		return *v.BoolOrNil()
	case "number":
		if n := v.IntOrNil(); n != nil {
			return *n
		}
		return *v.FloatOrNil()
	case "array":
		a := make([]any, len(v.Items))
		for i, x := range v.Items {
			a[i] = Unwrap(x)
		}
		return a
	case "object":
		o := make(map[string]any, len(v.Entries))
		for _, x := range v.Entries {
			o[x.Key] = Unwrap(x.Val)
		}
		return o
	}
	return nil
}

func Coerce(kind, itemKind string, present bool, value any, hasDefault bool, defaultValue any) any {
	if text, ok := value.(string); ok && present && (kind == "integer" || kind == "number") {
		if n, ok := fastInteger(text); ok {
			return n
		}
	}
	input, _ := Wire(value)
	fallback, _ := Wire(defaultValue)
	r, err := inputvalue.Coerce(context.Background(), inputvalue.InputValue{
		Kind: kind, ItemKind: itemKind, Present: present, Value: input, HasDefault: hasDefault, DefaultValue: fallback,
	})
	if err != nil {
		return value
	}
	values := make([]any, len(r.Items))
	for i, x := range r.Items {
		if x.Decimal != "" {
			values[i], _ = strconv.ParseFloat(x.Decimal, 64)
		} else {
			values[i] = Unwrap(x.Value)
		}
	}
	if r.Array {
		return values
	}
	return values[0]
}

// 1〜15 桁の ASCII の数字（先頭の - は 1 つまで）は i64 にも安全な整数にも必ず入る。標準の変換 1 回で整数にする。
// 桁の検査は ParseInt が行う。+ だけは ParseInt が受けるため除く。それ以外は従来の変換に渡す。
func fastInteger(text string) (int64, bool) {
	digits := len(text)
	if digits > 0 && text[0] == '-' {
		digits--
	}
	if digits < 1 || digits > 15 || text[0] == '+' {
		return 0, false
	}
	n, err := strconv.ParseInt(text, 10, 64)
	return n, err == nil
}

func CoerceNumber(text string) any {
	if n, ok := fastInteger(text); ok {
		return n
	}
	r, err := textinput.ParseNumber(context.Background(), text)
	if err != nil {
		return text
	}
	if r.Integer != nil {
		return *r.Integer
	}
	return decimal(text, r.Decimal)
}

func decimal(text, digits string) any {
	if digits != "" {
		n, _ := strconv.ParseFloat(digits, 64)
		return n
	}
	return text
}

func CoerceInteger(text string) any {
	if n, ok := fastInteger(text); ok {
		return n
	}
	r, err := textinput.ParseNumber(context.Background(), text)
	if err != nil {
		return text
	}
	if r.Integer != nil {
		return *r.Integer
	}
	// 指数の形の整数は ±(2^53−1) 以内なら整数で渡す。整数値でも範囲の外なら変換せず、型の検査で拒否させる。
	value := decimal(text, r.Decimal)
	if n, ok := value.(float64); ok && n == math.Trunc(n) {
		if math.Abs(n) <= 9007199254740991 {
			return int64(n)
		}
		return text
	}
	return value
}

func CoerceBoolean(text string) any {
	b, err := textinput.ParseBoolean(context.Background(), text)
	if err != nil || b == nil {
		return text
	}
	return *b
}

func BodyMedia(present bool, contentType string, declared ...string) (string, string, error) {
	if !present {
		return "", "none", nil
	}
	if contentType == "" {
		contentType = "application/octet-stream"
	} else {
		for _, media := range declared {
			if contentType == media {
				decoder, err := textinput.Decoder(context.Background(), media)
				return media, decoder, err
			}
		}
	}
	media, _, err := mime.ParseMediaType(contentType)
	if err != nil {
		return "", "none", err
	}
	decoder, err := textinput.Decoder(context.Background(), media)
	return media, decoder, err
}
