package input

import (
	"context"
	"math"
	"input/inputvalue"
	w "input/ssotcheck"
	"input/textinput"
	"mime"
	"strconv"
)

func wire(value any) w.WireValue {
	switch v := value.(type) {
	case string:
		return w.WireStr(v)
	case bool:
		return w.WireBool(v)
	case int:
		return w.WireInt(int64(v))
	case int64:
		return w.WireInt(v)
	case float64:
		return w.WireFloat(v)
	case []string:
		items := make([]w.WireValue, len(v))
		for i, s := range v {
			items[i] = w.WireStr(s)
		}
		return w.WireListOf(items)
	case []any:
		items := make([]w.WireValue, len(v))
		for i, x := range v {
			items[i] = wire(x)
		}
		return w.WireListOf(items)
	case map[string]any:
		fields := make([]w.WireField, 0, len(v))
		for k, x := range v {
			fields = append(fields, w.WireField{Key: k, Val: wire(x)})
		}
		return w.WireRowOf(fields)
	}
	return w.WireNull()
}

func unwrap(v w.WireValue) any {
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
			a[i] = unwrap(x)
		}
		return a
	case "object":
		o := make(map[string]any, len(v.Entries))
		for _, x := range v.Entries {
			o[x.Key] = unwrap(x.Val)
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
	r, err := inputvalue.Coerce(context.Background(), inputvalue.InputValue{
		Kind: kind, ItemKind: itemKind, Present: present, Value: wire(value), HasDefault: hasDefault, DefaultValue: wire(defaultValue),
	})
	if err != nil {
		return value
	}
	values := make([]any, len(r.Items))
	for i, x := range r.Items {
		if x.Decimal != "" {
			values[i], _ = strconv.ParseFloat(x.Decimal, 64)
		} else {
			values[i] = unwrap(x.Value)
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
	// 小数点・指数を持つ整数は ±(2^53−1) 以内なら整数で渡す。整数値でも範囲の外なら変換せず、型の検査で拒否させる。
	if r.Integer != nil {
		if r.Dotted && (*r.Integer > 9007199254740991 || *r.Integer < -9007199254740991) {
			return text
		}
		return *r.Integer
	}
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

func BodyMedia(present bool, contentType string) (string, string, error) {
	if !present {
		return "", "none", nil
	}
	if contentType == "" {
		contentType = "application/octet-stream"
	}
	media, _, err := mime.ParseMediaType(contentType)
	if err != nil {
		return "", "none", err
	}
	decoder, err := textinput.Decoder(context.Background(), media)
	return media, decoder, err
}
