"""Starlette と生成された入力変換・検査の接続。"""

from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from .input import coerce
from .validators import validate_overlay, validate_request


def _parameters(request: Request, specs):
    params = {"path": {}, "query": {}, "header": {}, "cookie": {}}
    for spec in specs:
        where, name = spec["in"], spec["name"]
        if where == "query":
            values = request.query_params.getlist(name)
            present = bool(values)
            value = values[0] if len(values) == 1 else values or None
        else:
            if where == "header":
                source = request.headers
            elif where == "cookie":
                source = request.cookies
            else:
                source = request.path_params
            present = name in source
            value = source.get(name)
        if not present and not spec["hasDefault"]:
            continue
        kind = spec["kind"]
        if value == "" and spec["nullable"] and kind != "string":
            params[where][name] = None
            continue
        if where == "query" and kind == "array" and not spec["effectiveExplode"] and present:
            value = [item for raw in values for item in raw.split(",")]
        params[where][name] = coerce(
            kind, spec["itemKind"], present, value, spec["hasDefault"], spec["defaultValue"],
        )
    return params


def overlay_input(request, operation_id, key, specs):
    params = _parameters(request, specs)
    validate_overlay(operation_id, key, params)
    return params


async def request_input(request, operation_id, specs, has_body):
    params = _parameters(request, specs)
    body = media_type = None
    if has_body and (raw := await request.body()):
        media_type = request.headers.get("content-type", "application/octet-stream")
        media_type = media_type.partition(";")[0].strip().lower()
        if media_type == "application/json" or media_type.endswith("+json"):
            body = await request.json()
        elif media_type.startswith("text/"):
            body = raw.decode()
        else:
            body = raw
    validate_request(operation_id, params, body, media_type)
    return params, body


def response(result):
    if isinstance(result, Response):
        return result
    if result is None:
        return Response(status_code=204)
    return JSONResponse(result)
