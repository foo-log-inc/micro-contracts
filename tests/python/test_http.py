"""引数は context と context/preset の api.yaml から生成したパッケージ名の順。"""

import asyncio
import json
import os
import sys
from importlib import import_module
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import unquote

from starlette.applications import Starlette
from starlette.exceptions import HTTPException
from starlette.responses import Response

from test_responses import Records


FIXTURES = Path(__file__).resolve().parents[1] / "fixtures" / "context"


def request_body(case):
    return bytes.fromhex(case["bodyHex"]) if "bodyHex" in case else case.get("body", "").encode()


async def send_request(app, case, *, json_body=False):
    headers = dict(case.get("headers", {}))
    if json_body and "body" in case:
        headers["content-type"] = "application/json"
    if "cookie" in case:
        headers["cookie"] = "; ".join(f"{k}={v}" for k, v in case["cookie"].items())
    path, _, query = case["url"].partition("?")
    scope = {
        "type": "http", "method": case["method"], "path": unquote(path),
        "server": ("test", 80), "scheme": "http",
        "query_string": query.encode(),
        "headers": [
            (k.lower().encode(), v.encode())
            for k, values in headers.items()
            for v in (values if isinstance(values, list) else [values])
        ],
    }
    messages = []

    async def receive():
        return {"type": "http.request", "body": request_body(case)}

    async def send(message):
        messages.append(message)

    await app(scope, receive, send)
    route = scope.get("route")
    return route.name if route else None, messages[0]["status"], messages[1]["body"]


# @verifies CR-001
async def check_routes(routes):
    m = sys.modules[routes.__module__]
    calls = []
    inputs = {}

    async def session(request, sid):
        calls.append("session")
        if sid == "deny":
            return Response(status_code=401)

    async def tenant(request, x_tenant):
        calls.append("tenant")
        assert x_tenant == 2

    async def activate(id, sid, body):
        calls.append("activate")
        assert body == {"title": "ok"} and (id, sid) == ("1", "ok")
        return m.Activate204()

    async def posts(id, limit):
        calls.append("posts")
        inputs.update(id=id, limit=limit)
        return []

    async def my_tab(tab, sid):
        calls.append("myTab")
        assert (tab, sid) == ("posts", "ok")
        return m.MyTab204()

    async def org_settings(org):
        calls.append("orgSettings")
        assert org == "acme"

    async def admin_page(page, sid):
        calls.append("adminPage")
        return m.AdminPage204()

    services = SimpleNamespace(
        User=SimpleNamespace(posts=posts, myTab=my_tab, orgSettings=org_settings, adminPage=admin_page),
        Item=SimpleNamespace(activate=activate),
    )
    app = Starlette(routes=routes(services, SimpleNamespace(session=session, tenant=tenant)))
    cases = json.loads((FIXTURES / "http.json").read_text())
    for case in cases:
        calls.clear()
        inputs.clear()
        operation, status, body = await send_request(app, case, json_body=True)
        actual = (operation, status, calls)
        assert actual == (case["operationId"], case["status"], case["calls"]), (case, actual)
        if "params" in case:
            assert inputs == case["params"], inputs
        if status == 204:
            assert body == b""
        if operation == "posts":
            assert json.loads(body) == []
    print(f"HTTP {len(cases)} 件合格")

    # 片方だけ認証対象の競合経路で、同じ拒否用 cookie を送って適用先を区別する。
    for url, name, protected in (
        ("/users/u1/posts", "posts", False),
        ("/users/me/posts", "myTab", True),
        ("/acme/settings", "orgSettings", False),
        ("/admin/settings", "adminPage", True),
    ):
        calls.clear()
        operation, status, _ = await send_request(app, {
            "method": "GET", "url": url, "cookie": {"sid": "deny"},
        })
        assert operation == name, (url, operation)
        if protected:
            assert (status, calls) == (401, ["session"]), (url, status, calls)
        else:
            assert calls == [name] and status in (200, 204), (url, status, calls)
    print("競合経路の認証対象・対象外 4 件合格")


async def check_preset(routes):
    fixture = FIXTURES / "preset"
    cases = [
        {**case, **case.get("overrides", {}).get("python", {})}
        for case in json.loads((fixture / "http.json").read_text())
    ]
    # 標準の json.loads が受け入れる非有限数も Schema 外で拒否する。
    example = next(case for case in cases if case["name"] == "追加キーの非有限数")
    for token in ("NaN", "Infinity", "-Infinity"):
        cases.append({**example, "name": token, "body": example["body"].replace("1e999", token)})
    for token in ("1e999", "NaN", "Infinity", "-Infinity"):
        for first, last, status in ((token, "1", 204), ("1", token, 400)):
            cases.append({
                **example, "name": f"重複キー {first} → {last}",
                "body": '{"title":"ok","n":' + first + ',"n":' + last + '}',
                "status": status, "calls": ["first", "second"] + (["postSecure"] if status == 204 else []),
            })
    calls = []
    overlays = {}
    inputs = []
    records = Records(routes)
    # 共通 fixture の期待値を、サービスが受け取る宣言順に並べる。
    forwarded = "injected sid values forwarded"
    fields = {
        "q": "ids lim opt composed maybe choice single mixed mode serial modes choices flag user.name s X-Num ratio",
        "extra": "ids csv repeated numbers integers limit code one refs",
        "getSecure": "id", "postSecure": "id body", "openOp": "id X-Limit",
        "nullDefaults": "int num flag text ints texts X-Count session",
        "getExtra": "id " + forwarded, "sharedValues": forwarded, "created": "kind", "found": "kind",
    }

    async def first(request, key):
        calls.append("first")
        if key == "deny":
            return Response(status_code=401)

    async def second(request, ten):
        calls.append("second")
        if ten == 9:
            return Response(status_code=403)

    async def injected(request, ten, value, sid, values, forwarded):
        calls.append("injected")
        overlays["injected"] = [ten, value, sid, values, forwarded]

    def service(name):
        async def run(*args):
            calls.append(name)
            inputs.extend(args)
        return run

    def expected(params, names):
        values = {k: v for group in params.values() for k, v in group.items()}
        assert values.keys() <= set(names.split()), values
        return [values.get(name) for name in names.split()]

    services = SimpleNamespace(A=SimpleNamespace(**{name: service(name) for name in fields}))
    handlers = SimpleNamespace(first=first, second=second, injected=injected)
    app = Starlette(routes=routes(services, handlers))
    for case in cases:
        calls.clear()
        inputs.clear()
        overlays.clear()
        operation, status, _ = await send_request(app, case)
        if case.get("notCalled"):
            assert not fields.keys() & set(calls), (case, calls)
            continue
        actual = (operation, status, calls)
        assert actual == (case["operationId"], case["status"], case["calls"]), (case, actual)
        if case.get("params") is not None:
            values = expected(case["params"], fields[operation])
            if operation == "postSecure" and request_body(case):
                values[-1] = case["expectedBody"] if "expectedBody" in case else json.loads(request_body(case).decode("utf-8-sig"))
            # == は 1・1.0・True を区別しないため、JSON の表記でも照合する。
            assert inputs == values, (case, inputs, values)
            assert json.dumps(inputs, sort_keys=True) == json.dumps(values, sort_keys=True), (case, inputs, values)
        if "overlayParams" in case:
            assert overlays == {"injected": expected(case["overlayParams"]["injected"], "X-Ten " + forwarded)}, (case, overlays)
    # @verifies FR-105
    inputs.clear()
    case = {"method": "POST", "url": "/secure/1",
            "headers": {"x-key": "ok", "x-ten": "2", "content-type": "application/json"},
            "body": '{"title":"a","n":1.0,"plain":2e0,"extra":3.0}'}
    _, status, _ = await send_request(app, case)
    assert status == 204
    body = inputs[-1]
    assert type(body["n"]) is int and type(body["plain"]) is int and type(body["extra"]) is float
    # 本文の整数の範囲。期待値は coercion.json の bodyPython 列。
    # 比較の正確さは ssot-contracts の側で決まる。BODY_RANGE_STRICT=1 で未達を失敗にする。
    unmet = []
    for row in json.loads((FIXTURES / "coercion.json").read_text()):
        if "bodyPython" not in row:
            continue
        calls.clear()
        inputs.clear()
        case = {"method": "POST", "url": "/secure/1", "headers": {"x-key": "ok", "x-ten": "2", "content-type": "application/json"},
                "body": '{"title":"a","n":' + row["in"] + '}'}
        try:
            _, status, _ = await send_request(app, case)
        except Exception as error:
            status = repr(error)[:60]
        want = row["bodyPython"]
        got = inputs[-1].get("n") if status == 204 and inputs else None
        if not ((status == 400) if want is None else (status == 204 and type(got) is int and got == int(want))):
            unmet.append((row["in"][:24], want, status, got))
    for item in unmet:
        print("本文の整数の範囲 未達", item)
    assert not (unmet and os.environ.get("BODY_RANGE_STRICT")), unmet
    # @verifies FR-104
    # 失敗の応答を 5 言語で同じにする。
    m = sys.modules[routes.__module__]
    valid = next(c for c in cases if c.get("operationId") == "postSecure" and c.get("status") == 204)
    original = (services.A.postSecure, handlers.second)
    assert records.take() == []
    valid = {**valid, "url": "/secure/MARK-id", "headers": {**valid["headers"], "x-mark": "MARK-header", "x-ten": "7654321"},
             "body": '{"title":"MARK-body"}'}
    count = 0
    for error, status, content, text in (
        (ValueError("x"), 500, b"", "ValueError: x"),
        (HTTPException(418, "x"), 500, b"", "HTTPException: 418: x"),
        (m.Respond(Response("r", status_code=409)), 409, b"r", None),
        (m.Respond(Response("r", status_code=1000)), 500, b"", "TypeError: Response "),
        (m.Respond("r"), 500, b"", "TypeError: str "),
    ):
        async def fail(*args):
            raise error

        for target in ("postSecure", "second"):
            services.A.postSecure, handlers.second = (fail, original[1]) if target == "postSecure" else (original[0], fail)
            calls.clear()
            _, *actual = await send_request(app, valid)
            assert actual == [status, content], (target, error, actual)
            assert calls == (["first", "second"] if target == "postSecure" else ["first"]), (target, calls)
            logged = records.take()
            assert len(logged) == (0 if text is None else 1), (target, logged)
            for line in logged:
                assert line.startswith("postSecure failed\n") and text in line, (target, line)
                assert "MARK" not in line and "7654321" not in line, (target, line)
            count += 1
    services.A.postSecure, handlers.second = original
    print(f"追加 HTTP {len(cases)} 件・失敗の応答 {count} 件合格")
    await check_responses(routes, services, SimpleNamespace(first=first, second=second, injected=injected))


async def check_responses(routes, services, handlers):
    """宣言した変種の status と、型の無い値の本文。契約に無い応答は Respond で返す。"""
    m = sys.modules[routes.__module__]
    values = {"object": {"a": 1}, "null": None, "string": "x"}

    async def created(kind):
        if kind == "202":
            return m.Created202(None)
        if kind == "299":
            raise m.Respond(Response("null", status_code=299, media_type="application/json"))
        return m.Created201(values.get(kind))

    async def found(kind):
        if kind == "response":
            raise m.Respond(Response("direct", status_code=202))
        return values[kind]

    services.A.created, services.A.found = created, found
    app = Starlette(routes=routes(services, handlers))
    rows = [
        {**row, **row.get("overrides", {}).get("python", {})}
        for row in json.loads((FIXTURES / "preset" / "responses.json").read_text())
        if "python" in row.get("languages", ["python"])
    ]
    failures = []
    for row in rows:
        request = {"method": "GET", "url": row["url"], "headers": row.get("headers", {})}
        _, status, body = await send_request(app, request)
        if (status, body.decode()) != (row["status"], row["responseBody"]):
            failures.append((row["name"], status, body.decode()))
    assert not failures, failures
    print(f"応答 {len(rows)} 件合格")


if __name__ == "__main__":
    asyncio.run(check_routes(import_module(sys.argv[1] + ".routes").routes))
    if len(sys.argv) > 2:
        asyncio.run(check_preset(import_module(sys.argv[2] + ".routes").routes))
