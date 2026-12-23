"""preset の同じ api.yaml から生成した 0.21.0 と比較先のパッケージ名を指定する。"""

import asyncio
import statistics
import sys
from importlib import import_module
from time import perf_counter_ns

from fastapi import APIRouter, FastAPI, Request, Response
from starlette.applications import Starlette

from test_http import send_request


async def measure(old, new):
    seen = []

    async def service(request, params, body):
        seen.append(params["query"]["lim"])

    async def handler(request, params):
        pass

    services = {"A": dict.fromkeys(("q", "getSecure", "postSecure", "openOp", "extra", "getExtra"), service)}
    handlers = dict.fromkeys(("first", "second", "injected"), handler)
    manual = APIRouter()
    # 手書き登録も同じ経路順で Request だけを受け、従来の入力検査を呼ぶ。
    for route in old.routes(services, handlers):
        route.endpoint.__annotations__["request"] = Request
        manual.add_api_route(route.path, route.endpoint, methods=list(route.methods),
                             name=route.name, response_class=Response, response_model=None)

    def fastapi(router):
        app = FastAPI()
        app.include_router(router)
        return app

    apps = {
        "0.21.0": Starlette(routes=old.routes(services, handlers)),
        "routes": Starlette(routes=new.routes(services, handlers)),
        "manual": fastapi(manual),
        "router": fastapi(new.router(services, handlers)),
    }
    case = {"method": "GET", "url": "/q?lim=5"}
    for name, app in apps.items():
        seen.clear()
        start = perf_counter_ns()
        operation, status, body = await send_request(app, case)
        elapsed = perf_counter_ns() - start
        assert status == 204 and body == b"" and seen == [5]
        print(name, case, operation, status, seen, elapsed, "ns")
        for _ in range(100):
            await send_request(app, case)

    samples = {name: [] for name in apps}
    names = list(apps)
    count = 2000
    for i in range(8):
        order = names[i % 4:] + names[:i % 4]
        for name in order:
            seen.clear()
            app = apps[name]
            start = perf_counter_ns()
            for _ in range(count):
                await send_request(app, case)
            samples[name].append((perf_counter_ns() - start) / count / 1000)
            assert len(seen) == count
    for name, values in samples.items():
        print(name, "μs", [round(v, 2) for v in values], "中央値", round(statistics.median(values), 2))
    for target, base in [("routes", "0.21.0"), ("router", "manual")]:
        print(target, "比", round(statistics.median(samples[target]) / statistics.median(samples[base]), 4))


if __name__ == "__main__":
    asyncio.run(measure(*(import_module(name + ".routes") for name in sys.argv[1:])))
