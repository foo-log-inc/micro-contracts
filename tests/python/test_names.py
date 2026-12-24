"""生成コードが内部で使う名前と同じ名前の component。tests/fixtures/names/api.yaml から python preset で生成したパッケージを使う。

PYTHONPATH=<生成先>:tests/python python3 -c 'import asyncio,test_names,user.routes; asyncio.run(test_names.check(user.routes.routes))'
"""

import json
import sys
from types import SimpleNamespace

from starlette.applications import Starlette

from test_responses import Records, send_request

NAMES = ("Route", "Protocol", "Exception", "ValueError", "TypeError", "RecursionError", "OverflowError", "JSONResponse",
         "App", "Closure")


# @verifies FR-124
async def check(routes):
    m = sys.modules[routes.__module__]
    records = Records(routes)

    async def fails(body):
        raise LookupError("x")

    count = 0
    for name in NAMES:
        async def echo(body):
            return getattr(m, f"Send{name}200")(body)

        ok = json.dumps({"id": "a", "step": 1.5, "self" + name: "b"}, separators=(",", ":"))
        large = '{"id":"a","step":1' + "0" * 400 + "}"
        deep = '{"id":' + "[" * 100_000 + "]" * 100_000 + "}"
        for service, body, status, response, logged in (
            (echo, ok, 200, ok, 0),
            (echo, "{", 400, "", 0),
            (echo, '{"id":1}', 400, "", 0),
            (echo, '{"id":"a","step":NaN}', 400, "", 0),
            (echo, large, 200, large, 0),
            (echo, deep, 400, "", 0),
            (fails, ok, 500, "", 1),
        ):
            app = Starlette(routes=routes(SimpleNamespace(A=SimpleNamespace(**{f"send{n}": service for n in NAMES}))))
            actual, _, text = await send_request(app, "POST", "/" + name, body)
            assert (actual, text.decode(), len(records.take())) == (status, response, logged), (name, body[:40], actual, text)
            count += 1
    print(f"名前 {len(NAMES)} 個・応答 {count} 件合格")
