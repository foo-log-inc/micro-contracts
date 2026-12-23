from .gen import coerce as _coerce


def coerce(kind, item_kind, present, value, has_default, default_value):
    result = _coerce(dict(kind=kind, itemKind=item_kind, present=present,
                          value=value, hasDefault=has_default, defaultValue=default_value))
    values = [float(x["decimal"]) if x["decimal"] else x["value"] for x in result["items"]]
    return values if result["array"] else values[0]
