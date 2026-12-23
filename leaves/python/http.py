"""Starlette と生成された入力変換・検査の接続。"""

from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from .input import body_media


async def read_body(request: Request):
    raw = await request.body()
    media, decoder = body_media(bool(raw), request.headers.get("content-type") if raw else None)
    if decoder == "json":
        return await request.json(), media
    if decoder == "text":
        return raw.decode(), media
    return (raw if decoder == "bytes" else None), media


def response(result):
    if isinstance(result, Response):
        return result
    if result is None:
        return Response(status_code=204)
    return JSONResponse(result)
