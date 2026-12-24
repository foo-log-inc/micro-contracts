# micro-contracts

[![npm version](https://img.shields.io/npm/v/micro-contracts.svg)](https://www.npmjs.com/package/micro-contracts) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![Node.js](https://img.shields.io/badge/Node.js-22.5.0%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.0%2B-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![OpenAPI](https://img.shields.io/badge/OpenAPI-3.x-6BA539?logo=openapiinitiative&logoColor=white)](https://www.openapis.org/)

**Contract-first vertical slices for TypeScript Web/API systems.**

micro-contracts is a contract-first toolchain for TypeScript Web/API development. It tackles common failure modes—**frontend/backend contract drift**, **duplicated "common" rules**, and **accidental breaking changes in public APIs**—by treating **OpenAPI as the Single Source of Truth (SSoT)**.

Contracts alone aren't enough—they must be **enforceable**. micro-contracts includes **[Enforceable Guardrails](docs/development-guardrails.md)** that prevent both humans and AI from bypassing the contract-first workflow: generated files may only change by regenerating them (drift and manifest integrity), changes stay inside allowed paths, and the contract itself is linted before anything is generated.

## Design Philosophy

![Architecture](docs/architecture.svg)

The core architecture is organized along two axes:

| Axis | Description | Example |
|------|-------------|---------|
| **Vertical (feature-aligned slices)** | A *module* is a feature-aligned contract boundary. The same contract spans UI (frontend) and API (backend). | `core`, `billing`, `users` |
| **Horizontal (cross-cutting concerns)** | Auth, tenancy, rate limiting, and shared error behavior are applied consistently via **OpenAPI Overlays**. | `x-middleware: [requireAuth, tenantIsolation]` |

### Key Differentiators

| # | Differentiator | What it means |
|---|----------------|---------------|
| 1 | **Vertical Modules + Horizontal Overlays** | Feature-aligned modules as contract boundaries; cross-cutting concerns (auth, rate-limit) injected via [OpenAPI Overlays](https://www.openapis.org/blog/2024/10/22/announcing-overlay-specification). |
| 2 | **OpenAPI as SSoT → Multi-artifact generation** | Single spec generates contract packages, server routes, and frontend clients. No manual sync required. |
| 3 | **Enforceable Guardrails** | Built-in checks prevent bypassing contract-first workflow—allowlist for changed paths, drift detection and manifest integrity for generated artifacts, plus your own commands as gated checks. See **[Guardrails](docs/development-guardrails.md)**. |
| 4 | **Public Surface Governance** | `contract-published` is extracted (not duplicated) from the master contract. `x-micro-contracts-non-exportable` fails generation if internal data leaks. |
| 5 | **Explicit Module Dependencies** | `x-micro-contracts-depend-on` declares cross-module dependencies. `deps/` re-exports only the types the declared operations reach; enables impact analysis. |
| 6 | **Screen Spec** | Declare frontend screen contracts (ViewModel, navigation, analytics events) in OpenAPI. One YAML drives typed navigation maps and event hooks. See **[Screen Spec](docs/screen-spec.md)**. |

---

## Who is this for?

| Scenario | Why micro-contracts helps |
|----------|---------------------------|
| **Modular monolith → microservices** | Same contracts work in monolith or split services; dependency tracking prevents hidden coupling |
| **Multiple teams sharing OpenAPI** | Explicit module dependencies make cross-team impact visible |
| **Published API with compatibility SLA** | `contract-published` extraction + `x-micro-contracts-non-exportable` fail-fast prevents accidental exposure |
| **Cross-cutting concerns at scale** | OpenAPI Overlays inject auth/rate-limit/tenancy and extension properties without copy-paste |

**Not the best fit for:** Single-developer projects, auto-generated UI from schema, multi-language SDK generation (use OpenAPI Generator instead).

---

## Quick Start

> Node.js 22.5.0 以上が必要です。この例では TypeScript 5.0 以上と ESM（`"type": "module"`）を使います。

micro-contracts は開発時のコード生成に使います。生成したアプリの実行に micro-contracts や ssot-contracts は不要です。5言語の preset で入力検査を生成する際に TypeScript のインストールは不要です。生成した TypeScript コードのコンパイルには TypeScript が必要です。Go の生成には gofmt が必要です。

| 生成先 | 実行環境（試験版） | フレームワークと依存 |
| --- | --- | --- |
| TypeScript | Node.js 22.23.5（下限 22.5.0） | Fastify 5.12.8。従来の出力で Ajv と ajv-formats を import する場合は両方を追加 |
| Go | Go 1.27 | 標準ライブラリと生成したパッケージ |
| Python | Python 3.11.2（下限 3.11） | Starlette 1.11.2（HTTP 10件・競合経路4件合格） |
| PHP | PHP 8.4 | Slim 4.16.3 と PSR-7 実装 |
| Rust | Rust 1.90.0 | axum 0.8.9、http-body-util 0.1、serde_json 1、regex 1、form_urlencoded 1。パス引数に固定の接尾辞が付く場合は matchit 0.9、percent-encoding 2、tower 0.5 の util 機能も必要 |

Go の生成サーバーは本文の大きさに上限を設けません。上限は前段のプロキシか利用者の middleware で設定してください。例えば `handler := http.MaxBytesHandler(generated.NewHandler(svc, hooks), maxBytes)` とすると、上限を超えたときに 413 を返します。

Go の `Service` と `Hooks` は型付きの引数を受け取ります。省略可能な引数と null を許す引数はそれぞれポインタで表し、両方を許す場合は二重ポインタで区別します。JSON 本文の型を一意に決められない欄（省略と null の両方を許す欄を含む）には `ssotcheck.WireValue` を使います。本文の既定値は補いません。本文全体の型が決まらない場合や複数の媒体を受け付ける場合は、従来どおり `any` で受け取り、JSON の数は `float64` になります。

型付き Handler の JSON 本文で省略と `null` の両方を許す欄には、検査済みの値が汎用の型（Go は `*ssotcheck.WireValue`、Rust は `Option<WireValue>`、TypeScript は `unknown`、Python は `Any`、PHP は `mixed`）で届き、次の版で契約に対応する型に変わる予定です。Python と PHP では型表記が許していても、必須欄の欠落や `null` を許さない欄への `null` は入力検査で 400 になります。

型付き Handler の path 引数が空の区間に当たる場合、TypeScript は空の値を許さない場合に 400 を返し、null を許す場合はサービスに `null` を渡します。Go・Python・PHP・Rust は 404 を返します。区間内の `%2F` は TypeScript・Go・Rust では引数の一部として復号されます。Python・PHP は復号後に経路を選ぶため、経路に一致しない場合は 404 になります。Python では末尾のスラッシュの有無によって 307 でリダイレクトされる場合があります。

整数の引数・本文の範囲は、生成した検査が言語ごとに次のとおり判定し、範囲外は 400 を返します。

| 生成先 | 整数の範囲 |
| --- | --- |
| TypeScript | ±(2^53−1) まで（型は number）。引数も JSON の本文の `integer` も同じ範囲 |
| Go・Python・PHP・Rust | 引数は 64 bit（−2^63〜2^63−1）まで。query・path・header の `1.0` のような小数点付きの形は、文字から正確に読み、64 bit に入れば受ける。指数の形（`1e3` など）は、±(2^53−1) 以内の整数値だけ受ける |
| Python・PHP | 本文の `integer` も 64 bit まで。±(2^53−1) の決めは、JSON の解析で浮動小数になる本文の値と指数の形の引数に当たる。型付き本文の `integer` 欄は `1.0` のような表記でも検査後に整数で渡す |
| Go | 型付き本文の `integer` は符号付き 64 bit。小数点または指数を含む整数表記は ±(2^53−1) まで |
| 従来の出力（Fastify と Lambda の雛形） | 整数の引数と JSON の本文は TypeScript と同じ ±(2^53−1) まで。空の path の引数（文字列）は 400 |
| 全言語 | `number` の引数の、64 bit に入らない整数の表記（30 桁など）は、TypeScript だけ数として受け、ほかの言語は 400 を返す |

Python では、JSON 本文の `number` に絶対値が 2^53 を超える整数が整数表記で指定された場合、精度を保つため、`float` と型指定された引数にも `int` のまま渡します。

Go で本文全体を型の無い値（`any`）として受ける操作と、TypeScript では、JSON の数は ±(2^53−1) まで正確です。Go では、`properties` に `type: integer` の欄として書くと 64 bit まで正確です。TypeScript では、`type: integer` の欄の ±(2^53−1) の外は 400 になります。型付きの本文の、型を一意に決められない欄は、Go でも整数を正確に受けます。

```bash
# 1. この例の開発依存を追加
npm install --save-dev micro-contracts typescript

# 2. Initialize module structure
npx micro-contracts init core --openapi path/to/your/spec.yaml

# 3. Generate all code
npx micro-contracts generate
```

```typescript
// 4. Use in your server
import { registerRoutes } from './core/routes.generated.js';
await registerRoutes(fastify);
```

> **What `init` creates**: The `init` command creates starter templates for **Fastify** (server) and **fetch API** (client).
> These are scaffolds to get you started — modify them for your framework (Express, Hono, Axios, etc.) or add new output types.
>
> **📦 Full working example**: See [`examples/`](./examples/) for a complete project with multiple modules, overlays, and cross-module dependencies.

---

## Core Concepts

### OpenAPI as Single Source of Truth (SSoT)

```
OpenAPI spec (spec/{module}/openapi/*.yaml)
    ↓ micro-contracts generate
Contract packages (packages/contract/{module}/)
    ├── schemas/types.ts       # Request/Response types
    ├── services/              # Service interfaces
    └── overlays/              # Overlay handler interfaces
    ↓
Server routes + Frontend clients (generated via templates)
```

### Modules vs Services

| Concept | Definition | Example |
|---------|------------|---------|
| **Module** | Logical contract boundary (OpenAPI + Service) | `core`, `billing`, `users` |
| **Service** | Deployment unit (can contain 1+ modules) | `api-server` |

A monolith may have multiple modules in one service. Start with multiple modules in one service and split later as needed.

### Contract Packages

| Package | Description | Compatibility Policy |
|---------|-------------|---------------------|
| `contract` | Master contract (all APIs) | Internal APIs can change freely |
| `contract-published` | Public APIs only (`x-micro-contracts-published: true`) | Must maintain backward compatibility |

**Key insight**: `contract-published` is **extracted from** `contract` (not generated separately). This ensures a single SSoT.

### Cross-cutting Concerns with Overlays

1. Mark operations with `x-middleware` (or custom extensions) in OpenAPI
2. Define overlay that adds params/responses when extension is present
3. Generator applies overlays and produces `openapi.generated.yaml`
4. Generate code from the result

> **📖 Deep Dive**: See **[OpenAPI Overlays (Deep Dive)](docs/overlays-deep-dive.md)** for complete examples and configuration.

### Screen Spec — Frontend Screen Contracts

Standard OpenAPI constructs can also define **frontend screen contracts** — bridging the API layer and UI components. A single YAML file drives ViewModel types, typed navigation maps, and analytics event hooks.

```
Screen Spec (OpenAPI YAML)
  ├── ViewModel Types       (from schemas — zero new template work)
  ├── Navigation Map        (from response links → typed routing)
  ├── Event Hooks           (from inline x-event → typed analytics)
  └── Interaction Bindings  (from x-interactions → typed in-page interactions)
```

Enable with `screen: true` in module config:

```yaml
modules:
  myScreens:
    openapi: spec/screens/screens.yaml
    screen: true
    outputs:
      screen-navigation:
        output: frontend/src/screens/navigation.generated.ts
        template: spec/default/templates/screen-navigation.hbs
      screen-events:
        output: frontend/src/screens/events.generated.ts
        template: spec/default/templates/screen-events.hbs
```

Initialize a screen module with starter files:

```bash
npx micro-contracts init myScreens --screens
```

> **📖 Deep Dive**: See **[Screen Spec](docs/screen-spec.md)** for the full guide — YAML structure, `x-screen-*` extensions, `TemplateContext.screens`, lint rules, and custom template examples.

---

## Directory Structure

```
project/
├── spec/                              # ✅ Human-edited (contract source of truth)
│   ├── redocly.yaml                   #    Global lint rules (Redocly)
│   ├── default/templates/             #    Handlebars templates (customizable)
│   ├── _shared/
│   │   ├── openapi/                   #    Shared schemas (ProblemDetails, etc.)
│   │   └── overlays/                  #    Cross-module overlays
│   └── {module}/
│       ├── openapi/{module}.yaml      #    OpenAPI spec
│       └── overlays/                  #    Module-specific overlays
│
├── packages/                          # ❌ Auto-generated (DO NOT EDIT)
│   ├── contract/{module}/
│   │   ├── schemas/                   #    Types, validators
│   │   ├── services/                  #    Service interfaces
│   │   ├── overlays/                  #    Overlay handler interfaces
│   │   ├── errors/                    #    Error shape (ProblemDetails, ApiError)
│   │   ├── http/                      #    Request reading the server templates share (cookies)
│   │   ├── streams/                   #    Stream framing (modules with stream responses)
│   │   └── deps/                      #    Re-exports from dependencies
│   └── contract-published/{module}/   #    Public API subset
│
├── server/src/{module}/
│   ├── routes.generated.ts            # ❌ Auto-generated (template: fastify-routes.hbs)
│   ├── lambda.generated.ts            # ❌ Auto-generated (template: lambda-routes.hbs, init --lambda)
│   ├── services/                      # ✅ Human-edited (service implementations)
│   └── overlays/                      # ✅ Human-edited (overlay implementations)
│
└── frontend/src/{module}/
    └── api.generated.ts               # ❌ Auto-generated (template: fetch-client.hbs)
```

> **Note**: `*.generated.ts` files are generated from Handlebars templates in `spec/default/templates/`.
> You can customize or replace templates for different frameworks (Express, Hono, Axios, etc.).
>
> **Why commit generated files?** Generated artifacts are committed to enable code review of contract changes and CI drift detection. If spec changes but generated code doesn't match, CI fails.

---

## OpenAPI Extensions

### Required Extensions

| Extension | Type | Description |
|-----------|------|-------------|
| `x-micro-contracts-service` | string | Service class name (e.g., `User`, `Order`) |
| `x-micro-contracts-method` | string | Method name to call (should match `operationId`) |

Every operation of a contract is generated, or is an error naming the operation: two operations
whose service and method are the same pair (their types would share a name), a `head`, `options`
or `trace` operation, and an operation declaring one parameter name in two of path, query and
cookie (the service's input holds one value under a name) all fail `lint` and `generate`.
A path item may be a `$ref` to `#/components/pathItems/<name>`.

### Optional Extensions

| Extension | Type | Description |
|-----------|------|-------------|
| `x-micro-contracts-published` | boolean | Include in `contract-published` (compatibility SLA) |
| `x-micro-contracts-non-exportable` | boolean | Operation- or schema-level. Linting fails when a published endpoint can reach it (`PUBLIC_ENDPOINT_NON_EXPORTABLE`) |
| `x-micro-contracts-depend-on` | string[] | Explicit dependencies on other modules' published APIs |
| `x-private` | boolean | Schema-level. A published endpoint that can reach it fails linting (`PUBLIC_ENDPOINT_PRIVATE_RESPONSE`) |

"Can reach it" covers every way one schema refers to another — whatever the keyword it is
under, a `$ref` target, and what is written beside a `$ref` — and every part of an operation
that reaches a schema: request bodies, parameters, callbacks and responses of any status
code, including through `components.requestBodies`, `components.parameters` and
`components.responses`. `contract-published` contains exactly what that same reachability
finds, and the security schemes its operations name, so nothing can ship unchecked. A webhook
(OpenAPI 3.1) is published, and checked, when its operation is marked `x-micro-contracts-published`
as any other. The same reachability enforces `x-micro-contracts-non-exportable`.

Once a module has no published operation left, `generate` removes the files it had generated in
the module's `contract-published` directory; files of your own there stay. An output under
`condition: hasPublicEndpoints` is no longer generated, and its last file is yours to delete.

### Screen Spec Extensions

Used in modules with `screen: true`. See **[Screen Spec](docs/screen-spec.md)** for details.

| Extension | Type | Placement | Description |
|-----------|------|-----------|-------------|
| `x-screen-const` | string | GET operation | Stable constant name (e.g., `HOME`) |
| `x-screen-id` | string | GET operation | Traceability ID (e.g., `SCR-001`) |
| `x-screen-name` | string | GET operation | Generated symbol name (e.g., `HomePage`) |
| `x-back-navigation` | boolean | GET operation | Supports history-based back navigation |
| `x-event` | string \| object \| `$ref` | GET / links / post,put,patch,delete / x-interactions | Inline analytics event declaration (v0.14+) |
| `x-interactions` | array | GET operation | In-page interaction bindings with optional events (v0.14+) |
| `x-events` | array | GET operation | **Deprecated** — use inline `x-event` instead |

### Example

```yaml
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      x-micro-contracts-published: true
      x-middleware: [requireAuth]            # Custom extension for overlays
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserListResponse'
```

### References into Other Files

A `$ref` may point into another file, relative to the file that holds it, when it points at a component — for example `'../../_shared/openapi/problem-details.yaml#/components/responses/NotFound'`, or a screen spec's ViewModel referencing `'../orders/openapi.yaml#/components/schemas/Order'`. Generation brings the component, and everything it references, into the module's own `components`: types, validators, routes and `openapi.generated.yaml` all use it under its own name. A reference into another file that points at anything other than a component, `#/components/<section>/<name>`, is an error, and so is a component brought in under a name the module already uses for a different definition.

### Module Dependencies

Declare dependencies with `x-micro-contracts-depend-on`:

```yaml
# spec/billing/openapi/billing.yaml
info:
  x-micro-contracts-depend-on:
    - core.User.getUsers
    - core.User.getUserById
```

Import via generated `deps/`:

```typescript
// ✅ Recommended: Import from deps/
import type { User } from '@project/contract/billing/deps/core';

// ❌ Avoid: Direct contract-published import
import type { User } from '@project/contract-published/core/schemas';
```

`deps/<target>.ts` re-exports named types only: those the declared operations
reach, plus their generated input types. Types the target publishes but no
declared operation reaches are not exposed. Each declared operation must exist
in the target module and be `x-micro-contracts-published: true` — otherwise
generation fails, since `contract-published` would not carry it.

---

## Configuration

Create `micro-contracts.config.yaml`. All paths support `{module}` placeholder.

### サーバーコードの生成（preset）

`micro-contracts generate` で経路、overlay、入力検査をまとめて生成できます。
使用する HTTP サーバーは `preset` と `server` で選びます。

| preset | server 省略時 | server: static |
|---|---|---|
| go | net/http | 非対応 |
| ts | Fastify | 非対応 |
| rust | axum | hyper 1 |
| python | Starlette | 非対応 |
| php | Slim | 非対応 |

既定は各言語の標準のフレームワーク（表の「server 省略時」）です。素のサーバーは `server: static` を指定した場合だけ生成し、選べるのは Rust の静的サーバー（hyper 1）だけです。静的サーバーが受け持つのは経路の選択、入力の検査、前後のフック、本文と header の上限、header の読み取り時間までです。圧縮、CORS の事前確認、TLS、接続数の上限は扱わないため、必要な場合は標準のフレームワークか前段で扱ってください。ファイル受信（`multipart/form-data`）は、`server` の指定によらず preset では扱いません（本文は JSON として復号します）。必要な場合は従来の出力（[Form Bodies](#form-bodies)）か、自分で書いた経路で受け取ってください。

Rust の `routes::listen(listener, handler)` は TCP_NODELAY を設定します。接続を自分で管理する場合や TCP_NODELAY を使わない場合は、`routes::serve(app, req)` を使い、header の読み取り時間を自分で制限してください。

経路の優先順、本文の上限、前後のフックと運用上の注意は[静的 HTTP サーバー](docs/static-server.md)を参照してください。
Rust のサービスとフックには、操作ごとの `Input` と `Hook` を渡します。サービスと前処理（`before_*`）の形は axum と静的サーバーで同じで、応答は `overlay::Response`（`Response<Full<Bytes>>`。http-body-util の `Full`）で返します。応答は `http::status(code)` で作成できます。axum の生成した経路は、返した応答を axum の `Response` に変換して返します。要求そのものは後処理（`after_*`。静的サーバーのみ）の `Call` で参照できます。型が未指定の配列要素は `WireValue`、本文で省略と `null` の両方を許す欄は `Option<WireValue>` で表します。
Rust で小数の最終桁まで正確な読み取りが必要な場合は、serde_json の `float_roundtrip` を有効にしてください。整数表記の値は i64 の範囲内で正確に読み取れます。
本文の `default` は値を補いません。省略した項目は、Rust では `Option` の `None` として届きます（引数の `default` は従来どおり値が入ります）。

```yaml
modules:
  user:
    openapi: api.yaml
    overlays: [handlers.yaml]
    outputs:
      backend:
        preset: ts
        output: gen/{module}
```

この例では `gen/user/routes.ts` の `registerRoutes(app, services, handlers)` を呼びます。
たとえば overlay 名が `session` と `tenant` なら、第3引数に `{ session, tenant }` を渡します。
各 handler は `(req, reply, <overlay の引数>...)` を受け取ります。overlay の引数は宣言順に別々の引数で渡り、型は生成する `Handlers` で確認できます。handler が応答を返すと後続の処理を終了します。必要な handler が欠けていると経路の登録時に例外になります。

Python の Starlette では、フックがある場合は `routes(services, handlers)`、ない場合は `routes(services)` で登録します。本文の上限は前段のサーバーかアプリケーションの middleware で決めます。生成した経路に既定の上限はありません。

次の例では、Starlette のアプリケーション `app` に上限をバイト数 `limit_bytes` で設定します。`Content-Length` の有無にかかわらず、受信した本文の累計が上限を超えると 413 を返します。

```python
from starlette.exceptions import HTTPException

class BodyLimit:
    def __init__(self, app, limit):
        self.app = app
        self.limit = limit

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        size = 0

        async def limited_receive():
            nonlocal size
            message = await receive()
            if message["type"] == "http.request":
                size += len(message.get("body", b""))
                if size > self.limit:
                    raise HTTPException(status_code=413)
            return message

        await self.app(scope, limited_receive, send)

app.add_middleware(BodyLimit, limit=limit_bytes)
```

経路だけを差し替えるには、`backend` と同じ階層に `backend.routes: { template: templates/routes.hbs }` を追加します。
`backend.overlay` と `backend.validators` も個別に指定できます。テンプレートの入力は [context v1](docs/context-v1.md) を参照してください。

5言語の preset は、入力の検査に必要なコードと実行用ライブラリを生成します。検査用の契約から型や Behavior は生成しません。既定値の適用と入力の型変換は従来どおりです。0.21.0 の出力に上書きした場合、以前の `checks` 内の `gen.*` は残りますが、入力検査はこれらのファイルを参照しません。

- 参照や複数のオブジェクトを含む `allOf` の各枝を個別に検査します。外側の `additionalProperties: false` は内側だけに定義した項目も拒否します。
- OpenAPI 3.0 の `nullable: true` は、`$ref` や `allOf` などの外側に指定した場合も `null` を許可します。
- 引数の型に文字列を含む場合は文字列を優先し、`integer` と `boolean` など文字列以外の型が複数ある場合は、`null` を除いて先頭の型に変換します。
- query の配列は `style: form` のカンマ区切り（`explode: false`）と同名パラメーターの繰り返し（`explode: true`）に対応します。`spaceDelimited`、`pipeDelimited`、`deepObject` は未対応です。
- 有限でない数を 400 とするのは、`integer`・`number` の型を書いた所の決めです。型を書いていない値（serde_json の `arbitrary_precision` を有効にした build で届く 1e400 など）は対象外です。

### defaults

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `contract.output` | string | yes | Output directory for contract packages |
| `contract.serviceTemplate` | string | no | Custom Handlebars template for service interface generation |
| `contractPublic.output` | string | yes | Output directory for public contract packages |
| `outputs.<id>.output` | string | yes | 通常は出力ファイル、preset では出力ディレクトリ |
| `outputs.<id>.template` | string | preset 以外で必須 | 通常の出力では作業ディレクトリを基準に解決する Handlebars テンプレートのパス |
| `outputs.<id>.overwrite` | boolean | no | Overwrite existing files (default: `true`) |
| `outputs.<id>.condition` | string | no | `hasPublicEndpoints` \| `hasOverlays` \| `always` (default: `always`). An output under `hasPublicEndpoints` is generated for a module with published operations, and rendered over what `contract-published` carries: those operations and their schemas |
| `outputs.<id>.enabled` | boolean | no | Enable/disable this output (default: `true`) |
| `outputs.<id>.config` | object | no | Template-specific configuration passed to context |

| `overlays.shared` | string[] | no | Overlay files applied to all modules |
| `overlays.collision` | string | no | `error` \| `warn` \| `last-wins` (default: `error`) |
| `server.output` | string | no | Output **file** path for generated routes (default: `server/src/{module}/routes.generated.ts`) |
| `server.template` | string | yes if `server` is declared | Handlebars template for the routes file |
| `server.servicesPath` | string | no | Path to the services object in Fastify (default: `fastify.services.{module}`) |
| `frontend.output` | string | no | Output **directory** for the client files (default: `frontend/src/{module}`) |
| `frontend.template` | string | yes if `frontend` is declared | Handlebars template for the client file |
| `frontend.client` | string | no | Client file name (default: `api.generated.ts`) |
| `frontend.service` | string | no | Service re-exports file name (default: `service.generated.ts`) |

`server` and `frontend` are the built-in equivalents of an `outputs` entry, kept for
existing configs. They generate only when declared, and only when no `outputs` entry
is configured — `outputs` supersedes them for a module. Prefer `outputs`.

An `outputs` entry is a template rendered to a path — nothing about it is
server-specific or frontend-specific — so `--server-only` / `--frontend-only`
apply to the built-in sections only. Select outputs with `--output`.

### modules.\<name\>

| Key | Type | Required | Description |
|-----|------|----------|-------------|
| `openapi` | string | yes | Path to OpenAPI spec file |
| `screen` | boolean | no | Enable screen spec mode (`x-screen-*` extensions, `TemplateContext.screens`) |
| `contract.output` | string | no | Override contract output directory |
| `contract.serviceTemplate` | string | no | Override custom service interface template |
| `contractPublic.output` | string | no | Override public contract output directory |
| `outputs.<id>.enabled` | boolean | no | Enable/disable specific output for this module |
| `outputs.<id>.*` | — | no | Override any output config field |
| `overlays` | string[] | no | Module-specific overlay files |
| `dependsOn` | string[] | no | Dependencies (`{module}.{service}.{method}`) |
| `server.*` | — | no | Override any `defaults.server` field |
| `server.enabled` | boolean | no | Disable built-in server generation for this module |
| `frontend.*` | — | no | Override any `defaults.frontend` field |
| `frontend.enabled` | boolean | no | Disable built-in frontend generation for this module |

Unknown keys are rejected: a mistyped key fails the run instead of being ignored.

### Example

```yaml
defaults:
  contract:
    output: packages/contract/{module}
  contractPublic:
    output: packages/contract-published/{module}
  outputs:
    server-routes:
      output: server/src/{module}/routes.generated.ts
      template: spec/default/templates/fastify-routes.hbs
    frontend-api:
      output: frontend/src/{module}/api.generated.ts
      template: spec/default/templates/fetch-client.hbs
  overlays:
    shared:
      - spec/_shared/overlays/middleware.overlay.yaml

modules:
  core:
    openapi: openapi/core.yaml
  billing:
    openapi: openapi/billing.yaml
    dependsOn:
      - core.User.getUsers
    outputs:
      frontend-api:
        enabled: false
```

---

## CLI Reference

> **Machine-readable contract**: The full CLI specification is available as [`cli-contract.yaml`](cli-contract.yaml) ([CLI Contracts](https://www.npmjs.com/package/cli-contracts) format). For the detailed reference with exit codes, output contracts, and AI agent policies, see **[CLI Reference (full)](docs/cli-reference.md)**.

### generate

Generate code from OpenAPI specifications.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-m, --module <names>` | Module names, comma-separated (default: all) |
| `--contracts-only` | Generate contract packages only |
| `--output <ids>` | Output ids to generate, comma-separated; glob patterns allowed (e.g. `'*routes*'`). Fails when a pattern matches no output |
| `--server-only` | Generate the built-in `server` section only (not valid with an `outputs` configuration) |
| `--frontend-only` | Generate the built-in `frontend` section only (not valid with an `outputs` configuration) |
| `--skip-lint` | Skip linting before generation |
| `--no-manifest` | Skip manifest generation |
| `--manifest-dir <path>` | Directory for manifest (default: the deepest directory holding every configured output) |

The manifest (`.generated-manifest.json`) lives in the deepest directory holding every
location the config generates to — the project root when outputs sit both in
`packages/` and next to the server code — and records the files there that the
`generated:` patterns of `micro-contracts.guardrails.yaml` match. Every run generates:
the manifest is a committed file, part of the change a check reads, so it is never
taken as a record that the outputs need no regenerating.

### init \<module\>

Initialize a new module structure with starter templates.

| Option | Description |
|--------|-------------|
| `-d, --dir <path>` | Base directory (default: `src`) |
| `-i, --openapi <path>` | OpenAPI spec to process (auto-adds extensions) |
| `-o, --output <path>` | Output path for processed OpenAPI |
| `--skip-templates` | Skip creating starter templates |
| `--screens` | Initialize as screen spec module (generates screen templates and starter spec) |
| `--lambda` | Also create the AWS Lambda handler template (`lambda-routes.hbs`), and configure it as the server output in place of the Fastify routes (see [AWS Lambda](#aws-lambda)) |

### lint \<input\>

Lint OpenAPI specification.

| Option | Description |
|--------|-------------|
| `--strict` | Treat warnings as errors |

Every operation requires `x-micro-contracts-service` and `x-micro-contracts-method`,
and both must be valid TypeScript identifiers: they key route collection and service
grouping, and are emitted verbatim into generated type names. Operations missing them
would be dropped from every artifact, so they are errors (`MISSING_X_SERVICE`,
`MISSING_X_METHOD`, `INVALID_X_SERVICE`, `INVALID_X_METHOD`). In screen spec mode
(`screen: true`) operations are consumed via `TemplateContext.screens` and these rules
do not apply.

An operation's success response is its lowest 2xx status code, else its `2XX` range, else
`default`: the service returns that response's body and the generated route answers with
that status (200 for `2XX` and `default`). An operation that declares none of them is an
error: declare the response a successful call returns. Its request body must be
`application/json` or a form (`multipart/form-data`, see [Form Bodies](#form-bodies)), and its
success response `application/json` or a stream — `text/event-stream`, `application/x-ndjson`
or `application/jsonl` — since a body in any other media type would be dropped from every
generated artifact; one declared otherwise is an error: remove that media type, and declare
the body in one of them. A stream declares the
schema of one event under `x-stream-event`, as a `oneOf` with `discriminator.propertyName`:
a stream without `x-stream-event`, or whose events have no discriminator, is an error. A
response of any other status, which documents an error, may use any media type; generated
code has a schema only for an `application/json` one.

`<input>` is linted under the rules of the module in `micro-contracts.config.yaml` whose
`openapi` it is — the rules `generate` applies to it — and as a service API spec when no
module declares it.

### check

Run guardrail checks.

| Option | Description |
|--------|-------------|
| `--only <checks>` | Run only specific checks (comma-separated) |
| `--skip <checks>` | Skip specific checks (comma-separated) |
| `--gate <gates>` | Run checks for specific gates only (1-5) |
| `-v, --verbose` | Enable verbose output |
| `--fix` | Auto-fix issues where possible |
| `-g, --guardrails <path>` | Path to `micro-contracts.guardrails.yaml` |
| `-d, --generated-dir <path>` | Directory holding the manifest (default: the one `generate` writes it to) |
| `--changed-files <path>` | Path to file containing changed files (for CI) |
| `--list` | List available checks |
| `--list-gates` | List available gates |

### pipeline

Run full guardrails pipeline: **Gate 1,2 → Generate → Gate 3,4,5**.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-v, --verbose` | Enable verbose output |
| `--skip <checks>` | Skip specific checks (comma-separated) |
| `--continue-on-error` | Continue running even if a step fails |
| `-g, --guardrails <path>` | Path to `micro-contracts.guardrails.yaml` |
| `-d, --generated-dir <path>` | Directory holding the manifest (default: the one `generate` writes it to) |
| `--no-manifest` | Skip manifest generation |
| `--skip-lint` | Skip linting before generation |
| `--contracts-only` | Generate contract packages only |
| `--output <ids>` | Output ids to generate, comma-separated; glob patterns allowed (e.g. `'*routes*'`). Fails when a pattern matches no output |
| `--server-only` | Generate the built-in `server` section only (not valid with an `outputs` configuration) |
| `--frontend-only` | Generate the built-in `frontend` section only (not valid with an `outputs` configuration) |

> See **[Enforceable Guardrails](docs/development-guardrails.md)** for gate details and CI configuration.

### deps

Analyze module dependencies.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-m, --module <name>` | Module to analyze |
| `--graph` | Output dependency graph (Mermaid) |
| `--impact <ref>` | Analyze impact of changing a specific API |
| `--who-depends-on <ref>` | Find modules that depend on a specific API |
| `--validate` | Validate dependencies against OpenAPI declarations |

### guardrails-init

Create a `micro-contracts.guardrails.yaml` configuration file.

| Option | Description |
|--------|-------------|
| `-o, --output <path>` | Output path (default: `micro-contracts.guardrails.yaml`) |

### manifest

Generate or verify manifest for generated artifacts.

| Option | Description |
|--------|-------------|
| `-d, --dir <path>` | Directory to scan (default: the one `generate` writes the manifest to) |
| `--verify` | Verify existing manifest |
| `-o, --output <path>` | Output manifest path |

### audit-openapi

Run LLM-based OpenAPI design quality audit. Evaluates path design, module boundary alignment, schema bloat, and cross-cutting concern coverage. Requires `agent-contracts-runtime`.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-m, --module <name>` | Module name to audit (default: all) |
| `-a, --adapter <name>` | SDK adapter (`claude`, `openai`, required unless `--show-prompt` is set) |
| `--model <name>` | LLM model override |
| `--show-prompt` | Output the constructed prompt without calling LLM |
| `--fail-on <level>` | Minimum severity for non-zero exit (`warning`, `error`, `critical`) |
| `-o, --output <file>` | Write result to a file |
| `--report-format <fmt>` | Output format (`json`, `text`, `yaml`; default: `text`) |

### review-published

Review published API surface for internal type leakage and backward compatibility risks.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-m, --module <name>` | Module name to review (default: all) |
| `-a, --adapter <name>` | SDK adapter (`claude`, `openai`, required unless `--show-prompt` is set) |
| `--model <name>` | LLM model override |
| `--show-prompt` | Output the constructed prompt without calling LLM |
| `--fail-on <level>` | Minimum severity for non-zero exit |
| `-o, --output <file>` | Write result to a file |
| `--report-format <fmt>` | Output format (default: `text`) |

### propose-overlays

Propose cross-cutting overlay candidates for authentication, tenancy, rate limiting, and audit logging.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-m, --module <name>` | Module name to analyze (default: all) |
| `-a, --adapter <name>` | SDK adapter (`claude`, `openai`, required unless `--show-prompt` is set) |
| `--model <name>` | LLM model override |
| `--show-prompt` | Output the constructed prompt without calling LLM |
| `--fail-on <level>` | Minimum severity for non-zero exit |
| `-o, --output <file>` | Write result to a file |
| `--report-format <fmt>` | Output format (default: `json`) |

### audit-guardrails

Audit guardrails configuration for drift detection and lint rule coverage. File permission and editing checks have been moved to `artifact-contracts`.

| Option | Description |
|--------|-------------|
| `-c, --config <path>` | Path to config file |
| `-g, --guardrails <path>` | Path to micro-contracts.guardrails.yaml |
| `-a, --adapter <name>` | SDK adapter (`claude`, `openai`, required unless `--show-prompt` is set) |
| `--model <name>` | LLM model override |
| `--show-prompt` | Output the constructed prompt without calling LLM |
| `--fail-on <level>` | Minimum severity for non-zero exit |
| `-o, --output <file>` | Write result to a file |
| `--report-format <fmt>` | Output format (default: `text`) |

> LLM commands require [`agent-contracts-runtime`](https://www.npmjs.com/package/agent-contracts-runtime) as a peer dependency. Install it to use these commands, or use `--show-prompt` to inspect the prompt without calling the LLM.

---

## Generated Code

### Service Interface

```typescript
// packages/contract/core/services/UserServiceApi.ts
export interface UserServiceApi {
  getUsers(input: UserService_getUsersInput): Promise<UserListResponse>;
  getUserById(input: UserService_getUserByIdInput): Promise<User>;
}
```

### Service Implementation

```typescript
// server/src/core/services/UserService.ts
import type { UserServiceApi } from '@project/contract/core/services/UserServiceApi.js';

export class UserService implements UserServiceApi {
  async getUsers(input) {
    // Input is HTTP-agnostic: { limit?: number, offset?: number }
    return { users: [...], total: 100 };
  }
}
```

### Request and Response Bodies

A request body is required only when its `required` is `true` (OpenAPI's default is `false`).
Otherwise the operation's input holds it as `data?`, a request without a body reaches the
service without `data`, and one with a body is validated as any other.

OpenAPI 3.0 reads `readOnly` and `writeOnly` by direction, and so does the generated code: a
`readOnly` property is required of a response only, and a `writeOnly` one of a request only and
is not sent in a response. A component that reads differently in a body — or references one that
does — is generated in the form for it beside the component itself, as `<Name>InRequest` or
`<Name>InResponse`, and the operation's types name that form:

```yaml
User:
  type: object
  required: [id, name, password]
  properties:
    id: { type: string, readOnly: true }
    name: { type: string }
    password: { type: string, writeOnly: true }
```

```typescript
export type User_createInput = { data: UserInRequest };  // { id?: string; name: string; password: string }
create(input: User_createInput): Promise<UserInResponse>;  // { id: string; name: string }
```

A schema whose `additionalProperties` is `true` or a schema admits properties it does not
declare, so a `writeOnly` property the service returns under one is sent: leave it out in the
service. In OpenAPI 3.1 both keywords are annotations, and validation is alike in both directions.

### Stream Responses

An operation whose success response is `text/event-stream` (server-sent events) or
`application/x-ndjson` / `application/jsonl` (one JSON value per line) streams events. The
schema of one event is declared under `x-stream-event`: a `oneOf` whose `discriminator`
names each event's type.

```yaml
responses:
  '200':
    description: Reply, as it is written
    content:
      text/event-stream:
        x-stream-event:
          oneOf:
            - $ref: '#/components/schemas/TextDelta'
            - $ref: '#/components/schemas/StreamEnd'
          discriminator: { propertyName: type }
```

The event type is the referenced component, or `<Service>_<method>Event` for an inline schema,
in `schemas/types.ts` and among the validators. The service returns its events as an
`AsyncIterable`:

```typescript
export interface ChatServiceApi {
  reply(input: Chat_replyInput): AsyncIterable<Chat_replyEvent>;
}
```

The contract package carries the framing, `streams/index.ts`: routes encode events with
`encodeStream` and clients decode them with `decodeStream`. A server-sent event is
`event: <discriminator value>`, `data: <the event as JSON>` and a blank line; NDJSON is one
event per line.

The starter Fastify route awaits the service's first event before sending anything, so a
service that fails at once answers through the error handler, as a JSON operation does. It
then sends the success status with the declared media type, and each event as the service
yields it, serialized by the event schema as a JSON response is: a property the schema does
not declare is not sent, and an event no member of the schema accepts ends the stream. When
the client goes away, the service's iterator is closed at its next yield: a service waiting
between events keeps running until it yields again. The starter fetch client returns the
events as an `AsyncIterable` to read with `for await`.

### Form Bodies

An operation whose request body is `multipart/form-data` takes a form. Its schema is an
object whose properties are its parts: a property that is a binary string — `format: binary`,
`contentEncoding: binary`, or a `contentMediaType` without `contentEncoding` — is a file, and
any other is a field, a string, number, integer or boolean (by its `type`, or by the values of
its `enum` or `const`). An array of either is a list, one part per item. A form schema that is
not an object of properties, or a property that is neither a field nor a file (an object, or a
nullable value), is an error.

```yaml
requestBody:
  required: true
  content:
    multipart/form-data:
      schema:
        type: object
        required: [caption, photo]
        properties:
          caption: { type: string }
          photo: { type: string, contentMediaType: image/jpeg, maxLength: 2097152 }
```

The schema keeps its own type in `schemas/types.ts` and among the validators, a file being a
string there. The service receives the form as `<Service>_<method>Form`, the same properties
with each file as its bytes (`Uint8Array`, or `Uint8Array[]` for a list); a form without files
is received as its schema's type.

```typescript
export interface Photo_uploadForm {
  caption: string;
  photo: Uint8Array;
}
export type Photo_uploadInput = { data: Photo_uploadForm };
```

The contract package of a module with a form carries `forms/index.ts`: routes read a form's
parts with `readForm`. It validates the form against its schema with each file as a binary
string — one character per byte, so `maxLength` bounds a file's size — and gives the service
each file as its bytes. A file under a property that is not a file, a field under one that is,
or a second file for a property that takes one, is answered with 400 before the service runs,
as is a form its schema refuses.

The starter Fastify routes read a form with [`@fastify/multipart`](https://github.com/fastify/fastify-multipart):
register it, without `attachFieldsToBody`, before the routes, which refuse to register
otherwise. Its limits apply: a file or field it cuts at a limit is answered with 413. The
route reads the form once the operation's overlays admit the request, and validates it with
the validator Fastify validates the rest with (`request.compileValidationSchema`).

```typescript
import multipart from '@fastify/multipart';

await fastify.register(multipart, { limits: { fileSize: 2 * 1024 * 1024 } });
await registerRoutes(fastify);
```

The starter fetch client sends each property as a part — a list as one part per item, a file's
bytes as a file — in a `FormData` body.

### Templates

`init` writes the starter templates to `spec/default/templates/` once and never overwrites them:
they are yours to change. A new version's fixes to them reach a project when it takes the new
templates — run `init` in an empty directory, with the `--lambda` or `--screens` you use, and
merge what changed into your copies — while
fixes to the values a template is given come with the version.

Fastify の既存プロジェクトでは、プロジェクトのルートで次の手順を実行します。
`cli` には更新した CLI の絶対パスを指定してください。差分があると `git diff --no-index` は終了コード 1 を返します。

```sh
cli="$PWD/node_modules/.bin/micro-contracts"
tmp=$(mktemp -d) || exit 1
(cd "$tmp" && "$cli" init core) || exit 1
for file in fastify-routes.hbs overlay-adapter.hbs; do
  git diff --no-index -- "spec/default/templates/$file" "$tmp/spec/default/templates/$file" || test "$?" = 1 || exit 1
done
```

独自の変更を残して必要な差分を取り込み、プロジェクトのルートで `"$cli" generate` を実行してから、既存の型検査と HTTP 試験を実行してください。

In a template, `{{value}}` writes the value as it is, except in an output named `.html`, `.htm`,
`.xhtml`, `.xml` or `.svg`, where it is escaped as HTML. A value of the contract may
hold a quote, a line break or a `*/`; these helpers write it so that it stays a value:

| Helper | Writes |
|--------|--------|
| `{{literal path}}` | A TypeScript literal, quotes included: `'/users/{id}'` |
| `{{property "input" name}}` | A property, whatever its name: `input.id`, `input['page-size']` |
| `{{comment summary}}` | Text inside a `/* … */` comment |

A route's `fastifyPath` is the path in the syntax of Fastify's router. The router cannot read a
parameter name such as `user-id`: a path with one names its parameters by their place, and
`pathParamAliases` tells the names a route gives `req.params` back. A route's `clientUrlPattern`
and `clientUrlPatternInput` are URLs to place in a template literal, each parameter encoded from
`params` or `input`. A path segment that evaluates to `.` or `..` raises an error before fetch because the URL standard reads it as a step
in the path, encoded or not. A query parameter's `explode` tells whether a list is sent as one entry per
item (`ids=a&ids=b`), as the generated servers read one, or as one value.

### Validators

`schemas/validators.ts` holds every schema as the JSON Schema Fastify validates requests and
serializes responses with, plus the path, query, header and cookie parameter schemas of each
operation (`<Service>_<method>PathParams`, `…QueryParams`, `…HeaderParams`, `…CookieParams`)
and its inline request body, response and stream event schemas (`…Body`; `…Response` for the
success response, and `…404Response`, `…4XXResponse` or `…DefaultResponse` for another;
`…Event`).
`schemas/types.ts` names the inline body types the same way. A header parameter schema names headers in lower case, as a
request delivers them, and is not in `allSchemas`: the starter routes give it to Fastify
inline (`schema.headers`), since Fastify matches header names case-insensitively only in an
inline schema. Fastify does not parse cookies, so a starter route reads the cookie parameters
from the Cookie header and validates them against `…CookieParams` with the validator Fastify
validates the rest with (`request.compileValidationSchema`). A request missing a required
header or cookie, or carrying one that does not match its schema, is answered with 400 before
the service runs. The service's input holds the path, query and cookie parameters; headers
are validated only. A client is called without cookies, which the browser sends: an operation
with cookie parameters gets a client input (`<Service>_<method>ClientInput`) — its input with
the cookie parameters optional — which the starter fetch client takes. Being wider than the
service's input, it lets the client still satisfy the service interface.

The starter fetch client calls `fetch` without a `credentials` option and takes no fetch
options, so the browser sends cookies under fetch's default, `same-origin`: with a request to
the page's own origin — directly, or through a dev-server proxy — and with no other. For an
API on another origin, set `credentials: 'include'` on the `fetch` calls in your copy of
`fetch-client.hbs`, and have the server allow credentialed CORS: an explicit allowed origin and
`Access-Control-Allow-Credentials: true` (with `@fastify/cors`, `credentials: true`). A cookie
sent to another site must also be `SameSite=None; Secure`.

Every validation keyword of the contract is kept. Only what JSON Schema spells differently is
translated (`$ref`, `nullable`, OpenAPI 3.0's boolean `exclusiveMinimum` /
`exclusiveMaximum`), and what never validates is left out: `x-*` extensions, the annotations
`example`, `examples`, `xml`, `externalDocs` and `discriminator`, and `$id` / `$schema` (each
schema is named by its component name). A `oneOf` selects its member by validating each one,
so a member is chosen by its `discriminator` tag when each member fixes the tag with `enum` or
`const`.

The starter routes (`fastify-routes.hbs`) register, for each operation, the schema of every
declared response whose body is `application/json`: the success response's under the status
the route answers with, any other under its status code — a range as Fastify reads it (`4XX`
as `4xx`), and `default`. Fastify serializes every response with the schema of its status, an
error included, so a property the contract does not declare for that status is not sent. The
server's error handler must therefore send the shape the contract declares for the error's
status — as the example's ProblemDetails handler (`examples/server/src/server.ts`) does: a body
missing a required property fails serialization and is answered with 500, which is what
Fastify's default error handler does for a `ProblemDetails` response.

Validate with Fastify's default validator options except `removeAdditional`, set to `false`.
Ajv validates each member of a `oneOf` or `anyOf` against the value itself, and with
`removeAdditional: true` — Fastify's default — validating a member removes every property that
member's `additionalProperties: false` does not allow, whether or not the member matches: a
valid value is rejected, or reaches the service with properties missing. With `false`, a
property a schema does not allow is rejected rather than removed — and a property a schema
without `additionalProperties: false` does not declare reaches the service, so a service reads
the fields its input declares rather than storing the value it receives as a whole.

```typescript
const fastify = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
```

Fastify validates with Ajv on JSON Schema draft-07. A contract using the keywords JSON Schema
2019-09 / 2020-12 added — `prefixItems`, `dependentRequired`, `dependentSchemas`,
`minContains` / `maxContains`, `unevaluatedProperties` / `unevaluatedItems` — stops Fastify
from starting (`strict mode: unknown keyword`). To use them, validate with Ajv on the 2020-12
dialect, with the options above (add `ajv` and `ajv-formats` to your dependencies). A validator set this way does not read `fastify.addSchema`, so it is given
the generated schemas itself; the generated routes still register them with Fastify, which
serializes responses with them.

```typescript
import Fastify from 'fastify';
import { Ajv2020 } from 'ajv/dist/2020.js';
import ajvFormats from 'ajv-formats';
import { allSchemas } from '@project/contract/core/schemas/index.js';

// Fastify's default validator options with removeAdditional: false, on the 2020-12 dialect.
const ajv = new Ajv2020({ coerceTypes: 'array', useDefaults: true, removeAdditional: false, allErrors: false });
ajvFormats.default(ajv);
// A custom validator does not read fastify.addSchema: give it every module's schemas, once each.
for (const schema of allSchemas) {
  if (!ajv.getSchema(schema.$id)) ajv.addSchema(schema);
}

const fastify = Fastify();
fastify.setValidatorCompiler(({ schema }) => ajv.compile(schema));
```

### AWS Lambda

`init --lambda` also writes `lambda-routes.hbs`, a handler for the events of an API Gateway
HTTP API (payload format 2.0) and of a Lambda function URL, and configures it as the server
output (`server/src/{module}/lambda.generated.ts`) in place of the Fastify routes. It runs a
module's operations without Fastify — one Lambda function per module — and needs `ajv`,
`ajv-formats` and `fast-json-stringify` in your dependencies.

```typescript
import { createHandler } from './billing/lambda.generated.js';
import { BillingService } from './billing/services/index.js';
import { requireAuth, tenantIsolation } from './billing/overlays/index.js';

export const handler = createHandler({
  services: { billing: new BillingService() },
  overlays: { requireAuth, tenantIsolation },
  basePath: '/prod', // what the event's path carries before the spec's paths, if anything
});
```

The handler answers as the starter Fastify routes do:

- It routes an event by `rawPath` and `requestContext.http.method`, a literal path segment
  before a parameter. A path no operation has is answered with 404, and another method of an
  operation's path with 405 and `Allow`.
- It validates the path, query, header and cookie parameters and the body against the
  schemas the Fastify routes use, with Fastify's default validator options except
  `removeAdditional: false` (see [Validators](#validators)), and words a refusal (400) as
  Fastify does (`querystring/limit must be integer`). The query is read from
  `rawQueryString`, a key given more than once being an array; headers in lower case; cookies
  from the event's `cookies`. A body is JSON, or for an operation taking a
  [form](#form-bodies), `multipart/form-data` read as the Fetch API reads one — decoded first
  when `isBase64Encoded` — and another content type is answered with 415. A form is read once
  the operation's overlays admit the request, as the Fastify route reads it.
- It runs the operation's overlays (`overlayAdapter.generated.ts`), then the service, and
  answers with the success status and the body serialized by the schema declared for it.

An error — a refused request, an overlay's refusal, a service's throw — is answered as the
contract's `ProblemDetails`, with `toProblemDetails` from the contract's `errors/`: a thrown
error's `status` or `statusCode` (400–599) is the response's status, any other error is 500
and logged, and its message is the title. The body is serialized by the schema declared for
that status, as Fastify serializes an error.

A [stream operation](#stream-responses) needs the response streaming of a function URL whose
invoke mode is `RESPONSE_STREAM`. For one, the template exports `createStreamHandler` too, a
handler wrapped in `awslambda.streamifyResponse` that sends each event as the service yields
it. When the response stream closes, the service's iterator is closed at its next yield: a
service waiting between events keeps running until it yields again. It answers the other
operations as `createHandler` does. `createHandler` answers a stream operation with all its
events at once, when the stream ends.

---

## Related Documentation

| Document | Description |
|----------|-------------|
| **[Examples](./examples/)** | Complete working project with multiple modules, overlays, and cross-module dependencies |
| **[CLI Reference](docs/cli-reference.md)** | Full CLI reference with exit codes, output contracts, and AI agent policies |
| **[CLI Contract](cli-contract.yaml)** | Machine-readable CLI specification ([CLI Contracts](https://www.npmjs.com/package/cli-contracts) format) |
| **[Screen Spec](docs/screen-spec.md)** | Frontend screen contracts — ViewModel, navigation, analytics events in OpenAPI |
| **[OpenAPI Overlays (Deep Dive)](docs/overlays-deep-dive.md)** | Complete overlay examples, JSONPath patterns, template context |
| **[Enforceable Guardrails (AI-ready)](docs/development-guardrails.md)** | CI integration, security checks, allowlist configuration |

---

## Comparison with Similar Tools

| Aspect | micro-contracts | OpenAPI Generator | ts-rest |
|--------|-----------------|-------------------|---------|
| **Primary focus** | Contract governance (server + frontend + CI) | Multi-language SDK generation | TypeScript-first contract |
| **SSoT** | OpenAPI | OpenAPI | TypeScript |
| **Multi-artifact generation** | ✅ contract + routes + clients | △ SDK-focused (different goal) | ✅ Strong client/server alignment |
| **Enforceable guardrails** | ✅ Built-in (drift, no direct edit, CI gates) | ❌ Requires separate design | ❌ Requires separate design |
| **Public API governance** | ✅ `contract-published` + fail-fast | ❌ Manual | ❌ N/A |
| **Module dependencies** | ✅ `x-micro-contracts-depend-on` + `deps/` | ❌ Manual | ❌ Manual |
| **Cross-cutting concerns** | ✅ OpenAPI Overlays | ❌ Manual | △ Code-level implementation |


---

## License

MIT
