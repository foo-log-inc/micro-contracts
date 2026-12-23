from .gen import coerce as _coerce
from .text_input import decoder, parse_boolean, parse_number


def coerce(kind, item_kind, present, value, has_default, default_value):
    result = _coerce(dict(kind=kind, itemKind=item_kind, present=present,
                          value=value, hasDefault=has_default, defaultValue=default_value))
    values = [float(x["decimal"]) if x["decimal"] else x["value"] for x in result["items"]]
    return values if result["array"] else values[0]


def coerce_number(text: str):
    result = parse_number(text)
    if result["integer"] is not None:
        return result["integer"]
    return float(result["decimal"]) if result["decimal"] else text


def coerce_boolean(text: str):
    result = parse_boolean(text)
    return text if result is None else result


def body_media(present: bool, content_type: str | None) -> tuple[str | None, str]:
    if not present:
        return None, "none"
    media = "application/octet-stream" if content_type is None else content_type.partition(";")[0].strip().lower()
    return media, decoder(media)
