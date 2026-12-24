# 変更履歴

## 未リリース

- Go（net/http）の `Service` と `Hooks` で引数と JSON 本文に生成した型を使います。浅いオブジェクトの復号に `encoding/json/v2` を使うため、生成コードには Go 1.27 以上が必要です。
- Python（Starlette）では、通常の戻り値に、契約に明示された 2xx のうち最小のステータスコードを使うようになりました。該当するコードがなければ 200 を使います。204 は本文なしで返し、それ以外では `None` を JSON の `null` として返します。
- PHP（Slim）では、通常の戻り値に、契約に明示された 2xx のうち最小のステータスコードを使うようになりました。該当するコードがなければ 200 を使います。204 は本文なしで返し、それ以外では `null` を JSON の `null` として返します。
- Rust の型付きハンドラでは、指数表記で指定された整数引数も、変換可能な場合は `i64` として渡すようになりました。
- TypeScript（Fastify）、Python（Starlette）、PHP（Slim）の経路では、入力の解析や検査が実行環境の上限に達した場合を、入力の検査の失敗（400）として扱うようになりました。反映するには、対応する版の `ssot-contracts` での再生成が必要です。
- TypeScript（Fastify）の生成コードでは、成功時の応答を `reply.send` を介さず戻り値で返すようになり、応答の処理が速くなりました。応答の内容は変わりません。
- TypeScript（Fastify）の生成コードでは、リクエストの `content-type` が契約の media type と完全に一致する場合に、正規化の処理を省くようになりました。受け入れる値と断る値は変わりません。
- 前からの経路の TypeScript（Fastify）の生成でも、成功時の応答を戻り値で返すようになりました。応答の内容は変わりません。生成し直すと応答の処理が速くなります。
- `content` を持つ引数（path・query・header・cookie）は対応していないため、生成時にエラーにするようになりました。エラーには操作・引数名・`in` を示します。`content` の代わりに `schema` で型を宣言してください。
- 整数の引数の範囲の扱いを 5 言語でそろえました。Go・Python・PHP・Rust では 64 bit に入る整数を正確に渡し、入らない値は 400 にします（500 を返しません）。
- TypeScript（Fastify）の生成コードでは、`integer` の引数と JSON の本文の項目が ±(2^53−1) を超えると 400 を返すようになりました。`number` の項目は変わりません。
- Python・PHP の生成コードでは、JSON の本文の `integer` の項目が 64 bit の範囲を超えると 400 を返すようになりました。
- TypeScript（Fastify）の生成コードでは、空の必須の path の引数（例: `/items` と `/items/{id}` を持つ契約での `GET /items/`）に 400 を返すようになりました。以前は service を空文字で呼んでいました。
- 従来の出力（Fastify と Lambda の雛形）でも、空の path の引数（文字列）は service に届かず 400 になります（今までは空文字が届きました）。整数の引数と JSON の本文は ±(2^53−1) の外を 400 にします。生成し直すと、path の引数の schema に `minLength: 1` が、整数を含む要求の schema に `minimum`・`maximum` が加わります。雛形（`fastify-routes.hbs`・`lambda-routes.hbs`）は、本文の検査に `requestBody.validatorName` を使うよう更新してください。
- Lambda の雛形では、空の path の引数は経路に一致せず 404 になります（service に届きません）。
- 整数の引数に指数の形の整数（`1e3` など）を書いた場合の扱いを、5 言語でそろえました。±(2^53−1) 以内の整数値なら整数で渡し、外なら 400 にします。`1.0` のような小数点付きの形は、文字から正確に読んで、言語の整数の範囲に入れば受けます（TypeScript は ±(2^53−1)）。`number` の引数の有限でない数（`1e999` など）も 400 にします。
- 本文に `anyOf` で整数と文字列の両方を許す項目では、±(2^53−1) の外の整数は文字列として届きます（Ajv の型の変換による）。

### 利用者のコードの変更

- 型付き Handler の JSON 本文で省略と `null` の両方を許す欄には、検査済みの値が汎用の型（Go は `*ssotcheck.WireValue`、Rust は `Option<WireValue>`、TypeScript は `unknown`、Python は `Any`、PHP は `mixed`）で届き、次の版で契約に対応する型に変わる予定です。Python と PHP では型表記が許していても、必須欄の欠落や `null` を許さない欄への `null` は入力検査で 400 になります。
- 5 言語の preset の経路は、サービスとフックを、契約の引数ごとの型付きの引数で呼ぶようになりました。引数を 1 つの map・dict・配列にまとめて渡す形は廃止しました。再生成した場合は、次の項目のとおりサービスとフックの実装を替えてください。
- 本文がある場合、契約にない媒体や不正な `Content-Type` には 415、指定がない場合や空文字の場合には 400 を返します。フック、引数の検査、媒体の判定、本文の解析の順で処理します。Fastify は chunked の要求を、内容が空でも本文ありとして扱います。
- Go では `http.MaxBytesHandler` で指定した上限を本文が超えると 413 を返します。
- Python と PHP では、型付き本文の `integer` 欄を `1.0` のように書いても、検査後は整数で渡します。入れ子の欄や配列の要素も対象です。
- TypeScript（Fastify）では、フックがない場合は `registerRoutes(app, services)`、ある場合は `registerRoutes(app, services, handlers)` を呼びます。`services` は生成した `Services` 型に従い、各メソッドは宣言した引数を順に受け取り、本文がある操作では最後に `body` を受け取ります。各 handler は `(req, reply, <引数>...)` を受け取ります（以前は service が `(params, body, req)`、handler が `(req, reply, params)`）。本文の引数の型は、`unknown` から契約に基づく型（生成する `handlerTypes.ts` の型。本文が必須でない操作では `| undefined` 付き）に変わります。生成し直すと、型の合わない実装で型検査のエラーが出る場合があり、修正が要ることがあります。
- Go: `NewHandler(svc Service, hooks Hooks)` を使います。`Service` は操作ごとのメソッド（`*http.Request`・型付きの引数・型付きの本文。型が決まらない本文は `any`）を、`Hooks` はフックごとのメソッドを持つ interface です（以前は `NewHandler(service, map[string]Overlay)` と `NewRouter`）。
- Python（Starlette）では、フックがない場合は `routes(services)`、ある場合は `routes(services, handlers)` を呼びます。`services` はサービス名の属性に操作の関数を持つオブジェクト、`handlers` はフック名の属性に関数を持つオブジェクトです。各関数は型付きの引数を受け取り、本文は契約に基づく型です（以前は dict と `(request, params)`）。
- PHP（Slim）: 登録の関数は `(App $app, Services $services, Hooks $hooks)` を受け取ります。`Services` はサービスごとの property を持つ interface、各サービスと `Hooks` は操作・フックごとのメソッドを持つ interface です（以前は配列と PSR-15 の middleware）。サービスの本文の引数は契約に基づく型です。フックは、`null` を返すと続行し、`Response` を返すとそこで応答を終えます。
- Rust（Axum）の標準の生成で、サービスとフックが操作ごとの型付きの引数を受け取るようになりました。0.21.4 用の `Handlers` の実装は、再生成の後はそのままではコンパイルできません。生成された `overlay.rs` のサービス別の trait と `Handlers` を実装してください。

  例えば、サービス `A` の操作 `getSecure` とフック `first` では、次のように引数の読み取りを変更します。関数名と型名の番号は生成結果に従ってください。

  | 対象 | 0.21.4 | 再生成の後 |
  | --- | --- | --- |
  | サービス | `Handlers::service` で操作名を判別し `params["path"]["id"]` を読む | `ServiceA0::get_secure_0` で `input: Input0` の `input.path_id` を読む |
  | フック | `Handlers::overlay_first_0` で `params["header"]["X-Key"]` を読む | `Handlers::before_first_0_0` で `params: Hook0_0` の `params.header_x_key` を読む |

  サービスの応答は `Ok(response)`、フックの続行は `Ok(Ok(()))`、フックで応答を返す場合は `Ok(Err(response))` を返します。型が未指定の配列の要素は `WireValue`、本文で省略と `null` の両方を許す項目は `Option<WireValue>` で届きます。本文の `default` は値を補いません。

- 生成した PHP は PHP 8.4 以上が必要になります（生成するサービスの interface が property を宣言するため）。

### 雛形の写しを持つ人が替える所

`spec/default/templates` の雛形を複写して使っている場合に、次の 2 か所を替えてください。替えなくても生成は通ります。

- 本文の検査の変数（`fastify-routes.hbs` の 2 行、`lambda-routes.hbs` の 1 行）。替えない時は、`$ref` で示す本文の整数の範囲だけが検査されず、生成時に警告が出ます。型の参照（`types.{{requestBody.schemaName}}`）は替えません。

  ```diff
  -  const {{typeNameBase}}BodySchema = { $ref: '{{requestBody.schemaName}}#' };
  +  const {{typeNameBase}}BodySchema = { $ref: '{{requestBody.validatorName}}#' };
  -      body: { $ref: '{{requestBody.schemaName}}#' },
  +      body: { $ref: '{{requestBody.validatorName}}#' },
  ```

  ```diff
  -      body: ajv.compile({ $ref: '{{requestBody.schemaName}}#' }),
  +      body: ajv.compile({ $ref: '{{requestBody.validatorName}}#' }),
  ```

- 成功の応答の最後の部分（`fastify-routes.hbs`。出力ありの経路と出力なしの経路）。替えなくても応答の内容は変わりません。

  ```diff
  -    return reply.code({{successStatus}}).send(output);
  +    reply.code({{successStatus}});
  +    return output;
  ```

  ```diff
  -    return reply.code({{successStatus}}).send();
  +    reply.code({{successStatus}});
  +    return;
  ```

### Fixed

- `check` と `pipeline` の `-g`（`--guardrails`）で指定したファイルがない場合の扱いを `audit-guardrails` とそろえ、`guardrails.yaml not found: <指定したパス>` を表示して終了コード 3 で終了するようにしました。パスを指定しない場合の動作は変わりません。
- Go・Python・PHP・Rust の生成物で、null を許し既定値が null の query・header・cookie が欠けた時に、型の零値でなく null を渡すようにしました。

## 0.21.4

- TypeScript・Go・Rust・Python・PHP の HTTP preset で、検査対象の引数がない操作の処理を簡略化しました。Go と Rust ではリクエストの値を直接検査します。
- PHP では、既定値を設定した nullable の非文字列ヘッダーがリクエストにない場合、既定値を使うようになりました。以前は `null` になる場合がありました。
- ssot-contracts を 0.21.32 に更新し、5 言語の入力変換コードを再生成しました。
- TypeScript の契約を再生成すると、`parseCookies` は空の Cookie ヘッダーの分割と、文字列を配列に変換する処理を省きます。呼び出しごとに独立した `Map` を返します。
- Fastify の `fastify-routes.hbs` と `overlay-adapter.hbs` も更新して再生成すると、引数のないフックだけを使う経路で、フック用の `HttpRequest` と検査関数の生成、Cookie の解析を省きます。必須引数がない場合は、欠落の検査に使う配列も作りません。独自の変更を残す更新手順は README を参照してください。

## 0.21.3

- Python の preset から FastAPI 用の router と with_components を外しました。Starlette 用の routes は変わりません。

## 0.21.2

- Python の preset に FastAPI 用の `router` と、OpenAPI の定義を合成する `with_components` を追加しました。従来の Starlette 用の `routes` も引き続き利用できます。

## 0.21.1

- 5言語の preset で入力検査専用のコードを生成します。Go、Python、PHP、Rust の `checks` 内の `gen.*` は新たに生成しません。
- Go、Python、PHP、Rust の preset で、プロパティやコンポーネント内の型付き `allOf` に対応しました。
- 5言語の preset で、参照や合成に付けた `nullable: true` と `anyOf`・`oneOf` の引数を、入力検査と同じ schema に基づいて変換します。
- 単一要素の `allOf` も元の構造を保持し、外側と内側の制約を個別に検査します。

## 0.21.0

- `outputs` の `preset` で TypeScript、Go、Python、PHP、Rust の経路、overlay、入力検査を生成できます。
- 例えば `backend` の preset で `backend.routes` の `template` を指定すると、経路のテンプレートだけを差し替えられます。
- 契約を共通・API・画面の3群に分け、同じ npm パッケージで配布します。
- 生成時に使用する `ssot-contracts` を dependencies に追加しました。依存先の `behavior-contracts` を含め、インストール容量が約10 MB増えます。
- Go、Python、PHP、Rust の検査を生成するには、開発依存に `typescript` を追加してください。Go では `gofmt` も必要です。
- 既存の設定をそのまま使う場合、設定変更は不要です。生成ファイルの内容は変わらず、manifest の生成器の版と更新日時が変わります。

## 0.20.11

- CLI と生成した TypeScript アプリの Node.js 下限を 22.5.0 に統一しました。
- npm 配布物から JavaScript と型宣言の source map を除外しました。

## 0.20.10

### CLI

- `audit-openapi`、`review-published`、`propose-overlays`、`audit-guardrails` は、設定がない場合、または読み込む設定や仕様が不正な場合に、原因を標準エラー出力に表示して終了コード 3 を返します。
- 上記 4 コマンドで LLM を実行するには `--adapter claude` または `--adapter openai` を指定してください。プロンプトの表示だけなら `--show-prompt` を使えます。既定の mock を廃止し、mock と gemini の明示指定、実行時の adapter の指定漏れには、利用できる選択肢を示して終了コード 1 を返します。
- `audit-guardrails -g` で明示した設定が読めない場合は終了コード 3 を返します。省略時は既定の設定を引き続き使用できます。
- `generate` と `pipeline` は module の OpenAPI、overlay、テンプレートの相対パスを設定ファイルのディレクトリから解決します。設定を作業ディレクトリ以外に置き、作業ディレクトリからの相対パスでこれらの入力を指定している場合は、設定ファイルからの相対パスに書き換えてください。出力先の基準と生成文書の出典の表記は変わりません。
- `deps` の一覧、依存関係の分析、`--validate` は info と operation の両方の依存宣言を読みます。

### 生成物と診断

- Fastify と Lambda の雛形は本文の解析・検証前に overlay を実行します。各 overlay の引数は呼び出し直前に検証します。認証が拒否した場合はそのステータスを返します。認証用の引数自体が必須で欠落している場合は従来どおり 400 です。既存のプロジェクトではルートと overlay adapter の雛形を更新し、再生成してください。
- overlay の parameter の衝突は name と in の組で判定します。場所が異なるだけで同じ名前の引数を上書きしたとは判定しません。
- operation の parameter、応答、media type、x-stream-event が null の場合や、参照が文字列でない場合は、入力位置を示して診断します。継承した名前は宣言された部品として扱いません。
- 公開操作が webhook だけの OpenAPI 3.1 文書でも公開契約と `hasPublicEndpoints` 指定の出力を生成します。最後の公開を解除すると公開契約の生成物を削除します。
- 公開の検査で schema の例や既定値などのデータを非公開の指定と誤認しなくなりました。同名のプロパティに付けた実際の指定は引き続き検査します。
- fetch client と `clientUrlPattern`、`clientUrlPatternInput` は、組み立てた区間が `.` または `..` になると、URL の正規化で宛先が変わるため、値と理由を示して送信前にエラーを返します。
- `camelCase` と `pascalCase` は先頭をそれぞれ小文字と大文字にし、ピリオド、ハイフン、アンダースコアの直後を大文字にします。`join` の区切りを省略するとカンマと空白で連結します。
- frontend の service の再エクスポートを有効にしました。examples から生成対象外の `packages/contract/_shared/overlays/index.ts` と manifest の記載を削除しました。
- Git が無視するビルド副産物を manifest に追加しなくなりました。今回の生成物と既存の記録は維持します。初回の `manifest` 単独実行では従来どおり全候補を記録します。副産物が登録済みの場合はそのファイルを削除して再生成してください。
