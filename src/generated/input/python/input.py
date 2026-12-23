import math

from .gen import coerce as _coerce
from .text_input import decoder, parse_boolean, parse_number


def coerce(kind, item_kind, present, value, has_default, default_value):
    if present and kind in ("integer", "number") and isinstance(value, str):
        fast = _fast_integer(value)
        if fast is not None:
            return fast
    result = _coerce(dict(kind=kind, itemKind=item_kind, present=present,
                          value=value, hasDefault=has_default, defaultValue=default_value))
    values = [float(x["decimal"]) if x["decimal"] else x["value"] for x in result["items"]]
    return values if result["array"] else values[0]


def _fast_integer(text: str):
    # 1〜15 桁の ASCII の数字（先頭の - は 1 つまで）は i64 にも安全な整数にも必ず入る。標準の変換 1 回で整数にする。
    # 空文字は isdigit が偽になる。それ以外は None を返して従来の変換に渡す。
    if len(text) <= 15 and text.isdigit() and text.isascii():
        return int(text)
    if text[:1] == "-" and len(text) <= 16:
        body = text[1:]
        if body.isdigit() and body.isascii():
            return int(text)
    return None


def coerce_number(text: str):
    fast = _fast_integer(text)
    if fast is not None:
        return fast
    result = parse_number(text)
    if result["integer"] is not None:
        return result["integer"]
    return _decimal(text, result)


def _decimal(text: str, result):
    if result["decimal"]:
        number = float(result["decimal"])
        # 有限でない数は変換せず、型の検査で拒否させる。
        return number if math.isfinite(number) else text
    return text


def coerce_integer(text: str):
    fast = _fast_integer(text)
    if fast is not None:
        return fast
    result = parse_number(text)
    # 小数点・指数を持つ整数は ±(2^53−1) 以内なら整数で渡す。整数値でも範囲の外なら変換せず、型の検査で拒否させる。
    if result["integer"] is not None:
        return text if result["dotted"] and abs(result["integer"]) > 9007199254740991 else result["integer"]
    value = _decimal(text, result)
    if type(value) is float and value.is_integer():
        return int(value) if abs(value) <= 9007199254740991 else text
    return value


def coerce_boolean(text: str):
    result = parse_boolean(text)
    return text if result is None else result


def body_media(present: bool, content_type: str | None) -> tuple[str | None, str]:
    if not present:
        return None, "none"
    media = "application/octet-stream" if content_type is None else content_type.partition(";")[0].strip().lower()
    return media, decoder(media)
