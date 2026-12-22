"""共通の api.yaml から生成したパッケージを対象にする（引数はパッケージ名）。"""

import asyncio
import json
import sys
from importlib import import_module
from pathlib import Path

from starlette.applications import Starlette
from starlette.responses import Response


FIXTURES = Path(__file__).resolve().parents[1] / "fixtures" / "context"


async def send_request(app, case):
    headers = dict(case.get("headers", {}))
    if "cookie" in case:
        headers["cookie"] = "; ".join(f"{k}={v}" for k, v in case["cookie"].items())
    if "body" in case:
        headers["content-type"] = "application/json"
    path, _, query = case["url"].partition("?")
    scope = {
        "type": "http", "method": case["method"], "path": path,
        "query_string": query.encode(),
        "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()],
    }
    messages = []

    async def receive():
        return {"type": "http.request", "body": case.get("body", "").encode()}

    async def send(message):
        messages.append(message)

    await app(scope, receive, send)
    return scope["route"].name, messages[0]["status"], messages[1]["body"]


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
                assert body == {"title": "ok"} and inputs == {"id": "1"}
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
        operation, status, body = await send_request(app, case)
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


if __name__ == "__main__":
    asyncio.run(check_routes(import_module(sys.argv[1] + ".routes").routes))
