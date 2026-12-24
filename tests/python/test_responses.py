"""Service の返り値への応答。tests/fixtures/responses/api.yaml と ov.yaml から python preset で生成したパッケージを使う。

要求と期待は同じフォルダの cases.json で、TypeScript・Go・Rust・PHP の試験と同じ物を使う。
PYTHONPATH=<生成先>:tests/python python3 -c 'import asyncio,test_responses,user.routes; asyncio.run(test_responses.check(user.routes.routes))'
"""

import asyncio
import json
import logging
import sys
from pathlib import Path
from types import SimpleNamespace

from starlette.applications import Starlette
from starlette.responses import Response

FIXTURE = Path(__file__).resolve().parents[1] / "fixtures" / "responses"
USER = {"id": 1, "name": "a", "nickname": None, "createdAt": "2026-01-01T00:00:00Z"}


class Records(logging.Handler):
    """生成した module の記録を、書き出す字のまま集める。"""

    def __init__(self, routes):
        super().__init__()
        self.lines = []
        logger = logging.getLogger(routes.__module__)
        logger.addHandler(self)
        logger.propagate = False

    def emit(self, record):
        self.lines.append(self.format(record))

    def take(self):
        lines, self.lines = self.lines, []
        return lines


async def send_request(app, method, url, body=None):
    messages = []

    async def receive():
        return {"type": "http.request", "body": (body or "").encode()}

    async def send(message):
        messages.append(message)

    path, _, query = url.partition("?")
    scope = {"type": "http", "method": method, "path": path, "server": ("test", 80), "scheme": "http",
             "query_string": query.encode(),
             "headers": [(b"x-mark", b"MARK-header")] + ([] if body is None else [(b"content-type", b"application/json")])}
    await app(scope, receive, send)
    headers = {k.decode(): v.decode() for k, v in messages[0]["headers"]}
    return messages[0]["status"], headers, b"".join(m.get("body", b"") for m in messages[1:])


def operations(m):
    async def echo(body):
        return body

    async def nothing(*args):
        return None

    async def get_user(id):
        return m.GetUser200(USER) if id == 1 else m.GetUser404({"code": "not_found"})

    async def text():
        return "s"

    async def nan():
        return {"x": float("nan")}

    async def raw():
        return m.Raw406(Response("<p>x</p>", status_code=299, media_type="text/plain"))

    async def respond():
        raise m.Respond(Response(status_code=201, headers={"location": "/x"}))

    async def error():
        raise RuntimeError("x")

    async def in_range(s):
        if s == 200:
            return m.Range200()
        if 200 <= s < 300:
            return m.Range2XX(s, {"code": "r"})
        return m.RangeDefault(s, {"code": "d"})

    async def hooked():
        return {"code": "h"}

    return dict(user=echo, getUser=get_user, users=echo, empty=nothing, none=nothing, nullable=nothing, text=text, nan=nan,
                raw=raw, respond=respond, error=error, range=in_range, shapes=echo, nulls=echo, input=nothing,
                hooked=hooked, names=echo, extras=echo, internalNames=echo, arrays=echo)


async def fail(request):
    raise RuntimeError("hook")


async def nothing_declared(value):
    return [value]


# @verifies FR-104, FR-106, FR-107, FR-124
async def check(routes):
    m = sys.modules[routes.__module__]
    handlers = operations(m)
    hooks = SimpleNamespace(fail=fail)
    records = Records(routes)
    app = Starlette(routes=routes(SimpleNamespace(A=SimpleNamespace(**handlers)), hooks))
    cases = [c for c in json.loads((FIXTURE / "cases.json").read_text()) if "python" not in c.get("except", [])]
    for case in cases:
        status, headers, body = await send_request(app, case["method"], case["url"], case.get("body"))
        assert status == case["status"], (case["id"], status, body)
        logged = records.take()
        assert len(logged) == (1 if status == 500 else 0), (case["id"], logged)
        if case["id"] == "error":
            assert logged[0].startswith("error failed\n") and logged[0].endswith("RuntimeError: x"), logged
        if "response" not in case:
            continue
        if case.get("decimal"):
            assert json.loads(body) == json.loads(case["response"]), (case["id"], body)
        else:
            assert body.decode() == case["response"], (case["id"], body)
        assert headers.get("content-type") == case["type"], (case["id"], headers)
        if "location" in case:
            assert headers["location"] == case["location"], (case["id"], headers)
    print(f"応答 {len(cases)} 件合格")

    # 宣言に無い型の値を返す実装。
    class Other:
        status_code = 200

    undeclared = {
        "getUser": ("/user/1", [USER, None, m.Raw200({"code": "x"}), Response("x"), m.GetUser200(None),
                                m.GetUser200({"id": 1}), m.GetUser404(USER)]),
        "nullable": ("/nullable", ["x", 1, [], {}, {"other": 1}]),
        "nan": ("/nan", [None, {}, {"x": float("inf")}, {"x": {1}}, {"x": object()}]),
        "text": ("/text", [b"x", {1}, Response("x")]),
        "raw": ("/raw", [m.Raw406("x"), m.Raw406(None), m.Raw406(Other()), m.Raw200(Response("x")), Response("x")]),
        "respond": ("/respond", [None, "x", [{"code": "x"}], {"other": "x"}]),
        "range": ("/range?s=1", [m.Range2XX("250", {"code": "x"}), m.RangeDefault(404.5, {"code": "x"}),
                                 m.RangeDefault(404, {})]),
    }
    count = 0
    for name, (url, values) in undeclared.items():
        for value in values:
            async def returns(*args):
                return value

            app = Starlette(routes=routes(SimpleNamespace(A=SimpleNamespace(**{**handlers, name: returns})), hooks))
            status, headers, body = await send_request(app, "GET", url)
            assert (status, headers.get("content-type"), body) == (500, None, b""), (name, value, status, headers, body)
            logged = records.take()
            assert len(logged) == 1 and logged[0].startswith(name + " failed\n"), (name, value, logged)
            count += 1
    print(f"宣言に無い型の値 {count} 件合格")

    # 記録に、要求の値を書かない。
    async def fails(value):
        raise RuntimeError("x") from LookupError("y")

    async def unsendable(value):
        raise m.Respond(value)

    count = 0
    marked = json.dumps({**USER, "name": "MARK-body"})
    for run, text in ((fails, "LookupError: y"), (unsendable, "TypeError: "), (nothing_declared, "Error: ")):
        app = Starlette(routes=routes(SimpleNamespace(A=SimpleNamespace(**{**handlers, "user": run, "getUser": run})), hooks))
        for method, url, body, name in (("POST", "/user", marked, "user"), ("GET", "/user/7654321", None, "getUser")):
            status, _, _ = await send_request(app, method, url, body)
            logged = records.take()
            assert status == 500 and len(logged) == 1, (name, status, logged)
            assert logged[0].startswith(name + " failed\n") and text in logged[0], logged
            assert "MARK" not in logged[0] and "7654321" not in logged[0], logged
            count += 1
    print(f"記録 {count} 件合格")

    # asyncio の取り消し。
    async def cancelled():
        raise asyncio.CancelledError

    app = Starlette(routes=routes(SimpleNamespace(A=SimpleNamespace(**{**handlers, "text": cancelled})), hooks))
    try:
        await send_request(app, "GET", "/text")
    except asyncio.CancelledError:
        print("取り消し 1 件合格")
    else:
        raise AssertionError("取り消しの件が一致しません")
