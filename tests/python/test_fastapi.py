"""test_http.py と同じ 2 つの生成先を引数に指定する。"""

import asyncio
import json
import sys
from importlib import import_module

from test_http import check_preset, check_routes, send_request


def application(*, routes):
    from fastapi import FastAPI

    app = FastAPI()
    app.include_router(routes)
    return app


def check_refs(document, node):
    if isinstance(node, list):
        for value in node:
            check_refs(document, value)
    elif isinstance(node, dict):
        if "$ref" in node:
            ref = node["$ref"]
            assert ref.startswith("#/"), ref
            target = document
            for part in ref[2:].split("/"):
                target = target[part.replace("~1", "/").replace("~0", "~")]
        for value in node.values():
            check_refs(document, value)


async def integration(basic, extra):
    from fastapi import Depends, FastAPI, Request, Response

    calls = []

    async def dependency():
        calls.append("depends")

    async def handler(request, params):
        pass

    async def service(request, params, body):
        calls.append(params["query"]["lim"])
        raise LookupError()

    def middleware(app):
        async def wrapped(scope, receive, send):
            calls.append("middleware")
            await app(scope, receive, send)
        return wrapped

    app = FastAPI()

    app.add_middleware(middleware)

    @app.exception_handler(LookupError)
    async def failure(request: Request, exc):
        calls.append("exception")
        return Response(status_code=409)

    services = {"A": dict.fromkeys(("q", "getSecure", "postSecure", "openOp", "extra", "getExtra"), service)}
    handlers = dict.fromkeys(("first", "second", "injected"), handler)
    app.include_router(extra.router(services, handlers), prefix="/v1", dependencies=[Depends(dependency)])
    assert "fastapi" in sys.modules
    original = app.openapi

    def custom():
        return {**original(), "x-app": True, "components": {"schemas": {"Local": {"type": "integer"}}}}

    app.openapi = extra.with_components(custom)
    operation, status, _ = await send_request(app, {"method": "GET", "url": "/v1/q?lim=5"})
    assert (operation, status, calls) == ("q", 409, ["middleware", "depends", 5, "exception"])
    for url in ["/docs", "/openapi.json"]:
        _, status, body = await send_request(app, {"method": "GET", "url": url})
        assert status == 200
    doc = json.loads(body)
    assert doc["x-app"] and "Local" in doc["components"]["schemas"]
    assert set(doc["paths"]["/v1/q"]["get"]["responses"]) == {"204"}
    assert doc["paths"]["/v1/secure/{id}"]["post"]["requestBody"]["content"]
    assert any(p["name"] == "lim" for p in doc["paths"]["/v1/q"]["get"]["parameters"])
    ranged = doc["paths"]["/v1/extra"]["get"]
    fallback = doc["paths"]["/v1/open/{id}"]["get"]
    for operation, key, kind in [(ranged, "2XX", "integer"), (fallback, "default", "string")]:
        responses = operation["responses"]
        assert responses["200"] == responses[key]
        assert responses[key]["content"]["application/json"]["schema"]["type"] == kind
    assert ranged["security"] == [{"ApiKey": []}]
    assert fallback["security"] == []
    check_refs(doc, doc)
    assert extra.with_components(app.openapi)() == doc
    conflict = extra.with_components(lambda: {"components": {"schemas": {"Limit": {"type": "string"}}}})
    try:
        conflict()
    except ValueError as error:
        assert "components/schemas/Limit" in str(error)
    else:
        raise AssertionError("同名の異なる型を受理しました")
    services = {"User": dict.fromkeys(("posts", "myTab", "orgSettings", "adminPage"), service),
                "Item": {"activate": service}}
    sample = application(routes=basic.router(services, {"session": handler, "tenant": handler}))
    schema = basic.with_components(sample.openapi)()
    check_refs(schema, schema)
    op = schema["paths"]["/users/{id}/posts"]["get"]
    assert [p["name"] for p in op["parameters"]] == ["id", "limit"]
    assert op["responses"]["200"]["description"] == "投稿"
    print("prefix・Depends・middleware・例外・OpenAPI の参照と競合の試験合格")


if __name__ == "__main__":
    basic, extra = [import_module(name + ".routes") for name in sys.argv[1:]]
    assert "fastapi" not in sys.modules
    asyncio.run(check_routes(basic.router, application))
    asyncio.run(check_preset(extra.router, application))
    asyncio.run(integration(basic, extra))
