package input

import (
	"context"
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

func CoerceNumber(text string) any {
	r, err := textinput.ParseNumber(context.Background(), text)
	if err != nil {
		return text
	}
	if r.Integer != nil {
		return *r.Integer
	}
	if r.Decimal != "" {
		n, _ := strconv.ParseFloat(r.Decimal, 64)
		return n
	}
	return text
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
