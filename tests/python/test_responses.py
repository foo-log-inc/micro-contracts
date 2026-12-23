"""サービスの戻り値と断る入力への応答。tests/fixtures/responses/api.yaml から python preset で生成したパッケージを使う。

PYTHONPATH=<生成先>:tests/python python3 -c 'import asyncio,test_responses,user.routes; asyncio.run(test_responses.check(user.routes.routes))'
"""

from types import SimpleNamespace

from starlette.applications import Starlette
from starlette.responses import Response


async def get(app, path, query=b""):
    messages = []

    async def receive():
        return {"type": "http.request", "body": b""}

    async def send(message):
        messages.append(message)

    scope = {"type": "http", "method": "GET", "path": path, "server": ("test", 80), "scheme": "http",
             "query_string": query, "headers": []}
    try:
        await app(scope, receive, send)
    except ValueError:  # 500 を送った後に、Starlette は例外を送り直す。
        pass
    return messages[0]["status"], dict(messages[0]["headers"]).get(b"content-type"), messages[1]["body"]


# @verifies FR-107, CR-002
async def check(routes):
    async def nothing(*args):
        return None

    async def text():
        return "s"

    async def nan():
        return {"x": float("nan")}

    async def direct():
        return Response(b"direct", status_code=201)

    services = SimpleNamespace(A=SimpleNamespace(empty=nothing, none=nothing, text=text, nan=nan, direct=direct, input=nothing))
    app = Starlette(routes=routes(services, SimpleNamespace()))

    status, _, body = await get(app, "/empty")
    assert (status, body) == (204, b""), (status, body)
    status, kind, body = await get(app, "/none")
    assert (status, kind, body) == (200, b"application/json", b"null"), (status, kind, body)
    status, _, body = await get(app, "/direct")
    assert (status, body) == (201, b"direct"), (status, body)
    status, kind, body = await get(app, "/text")
    assert (status, kind, body) == (200, b"application/json", b'"s"'), (status, kind, body)
    status, _, _ = await get(app, "/nan")
    assert status == 500, status
    for query in (b"", b"n=a"):
        status, _, _ = await get(app, "/input", query)
        assert status == 400, (query, status)
    print("応答 7 件合格")
