"""引数は context と context/preset の api.yaml から生成したパッケージ名の順。"""

import asyncio
import json
import sys
from importlib import import_module
from pathlib import Path
from urllib.parse import unquote

from starlette.applications import Starlette
from starlette.responses import Response


FIXTURES = Path(__file__).resolve().parents[1] / "fixtures" / "context"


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
        "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()],
    }
    messages = []

    async def receive():
        return {"type": "http.request", "body": case.get("body", "").encode()}

    async def send(message):
        messages.append(message)

    await app(scope, receive, send)
    route = scope.get("route")
    return route.name if route else None, messages[0]["status"], messages[1]["body"]


async def check_routes(routes):
    calls = []
    inputs = {}

    async def session(request, params):
        calls.append("session")
        if params["cookie"]["sid"] == "deny":
            return Response(status_code=401)

    async def tenant(request, params):
        calls.append("tenant")
        assert params["header"]["x-tenant"] == 2

    def service(name):
        async def run(request, params, body):
            calls.append(name)
            inputs.update({k: v for group in params.values() for k, v in group.items()})
            if name == "activate":
                assert body == {"title": "ok"} and inputs == {"id": "1", "sid": "ok"}
            if name == "posts":
                return []
        return run

    services = {
        "User": {n: service(n) for n in ("posts", "myTab", "orgSettings", "adminPage")},
        "Item": {"activate": service("activate")},
    }
    app = Starlette(routes=routes(services, {"session": session, "tenant": tenant}))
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
    cases = json.loads((fixture / "http.json").read_text())
    # 標準の json.loads が受け入れる非有限数も Schema 外で拒否する。
    example = next(case for case in cases if case["name"] == "追加キーの非有限数")
    for token in ("NaN", "Infinity", "-Infinity"):
        cases.append({**example, "name": token, "body": example["body"].replace("1e999", token)})
    registrations = json.loads((fixture / "registration.json").read_text())
    calls = []
    overlays = {}
    inputs = {}

    def handler(name):
        async def run(request, params):
            calls.append(name)
            overlays[name] = {k: v for k, v in params.items() if v}
            if name == "first" and params["header"]["X-Key"] == "deny":
                return Response(status_code=401)
            if name == "second" and params["header"]["X-Ten"] == 9:
                return Response(status_code=403)
        return run

    def service(name):
        async def run(request, params, body):
            calls.append(name)
            inputs.update({k: v for k, v in params.items() if v})
        return run

    services = {"A": {name: service(name) for name in (
        "q", "getSecure", "postSecure", "openOp", "extra", "getExtra", "sharedValues",
    )}}
    handlers = {name: handler(name) for name in ("first", "second", "injected")}
    for case in registrations:
        missing = case["missing"]
        try:
            routes(services, {k: v for k, v in handlers.items() if k != missing})
        except KeyError as error:
            assert error.args == (missing,), error
        else:
            raise AssertionError(case)

    app = Starlette(routes=routes(services, handlers))
    for case in cases:
        calls.clear()
        inputs.clear()
        overlays.clear()
        operation, status, _ = await send_request(app, case)
        if case.get("notCalled"):
            assert not services["A"].keys() & set(calls), (case, calls)
            continue
        actual = (operation, status, calls)
        assert actual == (case["operationId"], case["status"], case["calls"]), (case, actual)
        if "params" in case:
            assert inputs == case["params"], (case, inputs)
        if "overlayParams" in case:
            assert overlays == case["overlayParams"], (case, overlays)
    print(f"追加 HTTP {len(cases)} 件・登録不備 {len(registrations)} 件合格")


if __name__ == "__main__":
    asyncio.run(check_routes(import_module(sys.argv[1] + ".routes").routes))
    if len(sys.argv) > 2:
        asyncio.run(check_preset(import_module(sys.argv[2] + ".routes").routes))
