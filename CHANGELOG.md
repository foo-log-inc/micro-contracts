# 変更履歴

## 未公開

### 変更

- 設定のファイル（micro-contracts.config.yaml）・guardrails の設定のファイル・overlay の検査を、ssot-contracts の Contract（contracts/ の micro.config・micro.guardrails・micro.overlay）による検査に置き換えた。検査は ssot-contracts の `compile-behaviors --validators` が事前に生成した同期の検査（src/generated/behaviors/）で行う。未知のキー・削除したキー（移行の案内付き）・overlay の action の未知のキーと読まれない x-micro-contracts-* の拡張の文言は従来と同じである。
- YAML（と JSON）の読み込みを、js-yaml から ssot-contracts の YAML の解析（`ssot-contracts/check` の `parseYaml`）に置き換えた。設定・guardrails の設定・overlay・OpenAPI の文書と、外部の `$ref` が指すファイルが対象である。
- module の設定の解決（defaults からの継承、組み込みの既定値、出力のパスの `{module}`・`{Module}`・`{MODULE}` の置換）を、ssot-contracts の合成（contracts/ssot.config.yaml の設定の binding の `compose`）と micro.config の operation `resolvedModules` に置き換えた。組み込みの既定値は Contract の Schema の `default` に記載した。output の `output`・`template` の欠落の誤りは micro.module の不変条件で検査する。
- 設定と guardrails の設定の TypeScript の型（`MultiModuleConfig`・`ModuleConfig`・`ModuleDefaults`・`OutputConfig`・`ServerConfig`・`FrontendConfig`・`GuardrailsConfig` など）を、Contract から生成した型（src/generated/contract-types.ts）にした。名前は従来と同じである。
- OpenAPI の文書の外部の `$ref` の取り込みを、ssot-contracts の合成（contracts/ssot.config.yaml の OpenAPI の文書の binding の `compose.refs` の方式 `bundle`）に置き換えた。取り込める位置は、従来と同じく Components Object の section と `x-` の section の `#/components/<section>/<name>` である。
- overlay の適用（action の target が選ぶ operation への parameters・responses・その他の member の重ね合わせ、衝突の方針、overlay の値の外部の `$ref` の取り込み）を、ssot-contracts の合成（`compose.overlay` の `value` の規則）に置き換えた。利用者の overlay の文書は、実行ごとに合成の規則に変換する（src/ssot/config.ts）。どの action がどの operation に重なったかは、合成の記録（`overlay-applied`）から読む。`loadOpenAPISpec` は従来どおり同期の関数である。
- operation の解釈（path item と operation の parameter の継承と置き換え、parameter・request body・応答の `$ref` の連鎖の解決、request body と成功の応答の本文の media type・form の field と file・stream の event と discriminator、204・205 の content の検査と、それぞれの誤りの文言）を、micro.openapi の operation `resolvedOperations`（contracts/micro-openapi.contract.yaml）に置き換えた。文書の順と null の operation は、位置ごとの binding（contracts/micro-node.contract.yaml の micro.node）で読む。生成と lint は文書ごとに 1 回この operation を実行し、結果の位置から文書の値を読む（src/ssot/operations.ts）。overlay が注入する parameter の `$ref` も同じ operation が解決する。結果と誤りの文言は従来と同じである。
- lint の規則（code 21 種）を、ssot-contracts の Contract（contracts/ の micro.lint と、service の module の micro.service-lint）の不変条件に置き換えた。規則と Contract の不変条件の対応は docs/lint-rules-mapping.md に記載した。lint は operation を resolvedOperations の解釈で読む（従来と同じ）。報告する code・重大度・文言・位置は従来と同じである。
- module の依存の読み取りと検査（OpenAPI の文書の `x-micro-contracts-depend-on` の宣言、設定の `dependsOn` が宣言されているかの検査、`deps` の一覧・`--graph`・`--impact`・`--who-depends-on` の計算）を、ssot-contracts の Contract（contracts/ の micro.module-dependencies、micro.openapi の operation `declaredDependencies`、micro.config の operation `dependencies`）に置き換えた。`generate` と `deps` は同じ宣言を読む。
- `extractDependencies`（公開の API）、insight-provider の module と operation の依存の辺、`generate` の deps/ の再 export の依存の読み取りを、同じ micro.openapi の operation `declaredDependencies` に置き換えた。宣言の読み取りは Contract の 1 か所である。
- `$ref` の到達（公開の契約〔contract-published〕に残す部品と、deps/ の再 export が公開する Schema）を、micro.component の Relation `reaches` の閉包（contracts/ の micro.reach）に置き換えた。lint の到達と同じ Relation である。
- `generate` と `init` が書く全てのファイルを、ssot-contracts の `generate` の binding で書くようにした（src/ssot/write.ts）。契約のパッケージの固定のファイル（errors・http・streams・forms・schemas/index・index）、deps/ の再 export、frontend の service の再 export、docs/openapi.generated.yaml の見出し、`init` の雛形（starter templates・設定・container など）は、renderers/ の Renderer Contract と templates/ のファイルにした（src/cli/templates.ts を削除）。型・validator・service の interface・利用者のテンプレートの出力は、生成器が作った内容を raw の Renderer Contract で書く。内容が同じファイルは書かない（`Unchanged`）。`init` と outputs の `overwrite: false` は、既にあるファイルを残す指定（`ifExists: keep`）で書く。
- docs/openapi.generated.yaml と `init --openapi` が書く OpenAPI の文書の YAML を、js-yaml から ssot-contracts の yaml の Engine（renderers/yaml.renderer.yaml）で書くようにした。YAML 1.1 の読み手が別の型に読む文字列（`n`・`y`・日付の形など）は、従来と同じく引用符で書く（Engine の `yaml11Compatible`）。`init --openapi` と guardrails の OpenAPI の文書の探索は、文書を ssot-contracts の YAML の解析で読む。js-yaml を dependencies から除いた（試験だけが使うため devDependencies に置く）。
- 公開の契約（contract-published）の文書と、`hasPublicEndpoints` の出力が読む文書の組み立て（公開の operation・その tag・到達する部品の選び出し）を、Contract の operation（contracts/ の micro.reach の `publicDocument`。出力の参照の `document` の `override`）に置き換えた。文書の他の member の位置と順は従来と同じである。
- テンプレートの描画を、ssot-contracts の Renderer Contract と handlebars の Engine にした。設定の outputs・server・frontend のテンプレートと service のテンプレート（`serviceTemplate`）は、テンプレートのファイルを読む Renderer Contract（src/ssot/config.ts の `projectRenderer`）で描画し、組み込みの service の interface・services/index.ts・overlays/index.ts は renderers/ と templates/ の Renderer Contract とテンプレートで描画する。src の handlebars の import を除いた（handlebars は ssot-contracts の Engine が読むため dependencies に残す）。値の escape は従来と同じ（outputs・server・frontend のテンプレートは HTML の特殊文字を escape し、service のテンプレートは escape しない）。
- テンプレートの helper は ssot-contracts の標準の helper と、micro-contracts の helper（`comment`・`overlayTypeName`・`refName`・`hasEvent`・`eventParamsSignature` と、標準の helper の別名 `length`・`includes`・`uppercase`・`lowercase`。src/ssot/helpers.ts）である。
- TypeScript の名前の規則（operation の型の名前、service の key、overlay の型の名前、property の key、comment の文）を src/ssot/naming.ts の 1 か所にした。
- 依存の ssot-contracts を 0.21.6 から 0.21.8（完全固定）に上げた。YAML のファイルの読み込みは、contracts/ssot.config.yaml の `yaml.mergeKeys` により、従来（js-yaml）と同じく YAML 1.1 の merge key（`<<`）を合成する。
- 開発の依存の cli-contracts を 0.37.7（完全固定）に上げ、生成した program の runtime の import を `ssot-contracts/bc-runtime` にした（devDependencies の behavior-contracts を除いた）。

### 修正

- `generate` が frontend の出力（設定の `frontend.service`、既定は service.generated.ts）に書く service の再 export のファイルが、先頭の文書のコメント `/**` を閉じず、ファイル全体がコメントになって export が 1 件も効いていなかった（foo-log-inc/micro-contracts#226「generate が書く frontend の service の再 export のファイルが /** を閉じず、ファイル全体がコメントになり export が効かない」）。コメントを閉じ、API の client と契約の型・service・errors を再 export する。
- `init --lambda` が書く Lambda の handler のテンプレート（spec/default/templates/lambda-routes.hbs）が、overlay を route の handler の中で、本文を解析し要求を検証した後に動かし、認証の無い要求に 401・403 でなく検証の 400 を返していた（foo-log-inc/micro-contracts#227「init の Lambda の handler のテンプレートが overlay を本文の解析と検証の後に動かし、認証の無い要求に 401 でなく検証の 400 を返す」。Fastify のルートの foo-log-inc/micro-contracts#200 と同じ型の欠陥）。overlay を、route が event に一致した直後、本文の解析と検証の前に動かす。overlay が受け取る要求の params と query は送られたままの値で、body は無い。既存のプロジェクトは、テンプレートを新しい版に置き換えて `generate` を実行する（`init` は既にあるテンプレートを上書きしない）。
- `audit-guardrails` の `-g`（`--guardrails`）に存在しないファイルを指定しても誤りにせず、既定の guardrails の設定のまま終了コード 0 で動いていた（foo-log-inc/micro-contracts#218「audit-guardrails の -g に存在しないファイルを指定しても誤りにせず、既定の設定のまま終了コード 0 で動く」）。明示した guardrails の設定のファイルが無い・読めない場合は、`Cannot read guardrails config: …` と契約の終了コード 3 で終わる。同じ読み込みを使う `check`・`pipeline`・`manifest` の `-g` も、既定の設定を使わずに失敗する。パスを明示せず既定の候補のファイルも無い場合の既定の設定は従来どおりである。
- examples の packages/contract/_shared/overlays/index.ts は自動生成と書かれ、examples の生成物の manifest に載っていたが、`generate` が書かず、どこからも使われていなかった（foo-log-inc/micro-contracts#217「examples の自動生成と書かれた _shared/overlays/index.ts を generate が作らず、どこからも使われていない」）。ファイルと manifest の行を削除した（公開のパッケージには含まれない）。
- LLM の 4 command（`audit-openapi`・`review-published`・`propose-overlays`・`audit-guardrails`）の既定の adapter（mock）が、入力によらず構造化した結果を取り出せない誤りを標準出力に書いて終了コード 1 で失敗していた（foo-log-inc/micro-contracts#215「LLM の 4 command の既定の adapter mock が、入力によらず終了コード 1 で失敗する」）。また、契約の `--adapter` の選択肢にある `gemini` が常に `Unknown adapter` と終了コード 12 になっていた（foo-log-inc/micro-contracts#216「--adapter gemini が契約の選択肢にあるのに常に終了コード 12 になる」）。契約の `--adapter` の選択肢を `claude`・`openai` にし、既定の adapter を除いた。`--adapter` と `--show-prompt` のどちらも無い実行は、handler の前に `error: option '-a, --adapter <name>' or option '--show-prompt' is required`（終了コード 1）で拒否する。`--adapter mock`・`--adapter gemini` は選択肢の外の値として終了コード 1 で拒否する。
- `init` が書く Fastify のルートのテンプレート（spec/default/templates/fastify-routes.hbs）が、overlay を route の handler の中で、Fastify が本文を解析し要求を検証した後に動かし、認証の無い要求に 401・403 でなく本文の検証の 400 を返していた（foo-log-inc/micro-contracts#200「init の Fastify のルートが overlay を検証・本文の解析の後に動かし、認証の無い要求に 401 でなく検証の 400 を返す」）。overlay を各ルートの `onRequest` の hook で、本文の解析と検証の前に動かす。overlay が受け取る要求の params と query は送られたままの値で、body は無い。既存のプロジェクトは、テンプレートを新しい版に置き換えて `generate` を実行する（`init` は既にあるテンプレートを上書きしない）。
- `deps --validate` が、operation の `x-micro-contracts-depend-on` を読まず、`generate` が受理する依存の宣言（operation だけに宣言した依存）を拒否していた（foo-log-inc/micro-contracts#225「deps --validate が operation の x-micro-contracts-depend-on を読まず、generate が受理する依存の宣言を拒否する」）。`deps` は info と各 operation の宣言を読む。
- 別のディレクトリの設定を `-c`（`--config`）で渡すと、`deps`・`lint` などは module の OpenAPI の文書を設定のファイルのディレクトリから読み、`generate` は作業ディレクトリから読んで失敗していた欠陥を修正した（foo-log-inc/micro-contracts#220「別のディレクトリの設定を -c で渡すと、deps と generate で openapi のパスの基準が異なり generate が失敗する」）。module の OpenAPI の文書と overlay（`defaults.overlays.shared`・`modules.<名前>.overlays`）の相対のパスは、全ての command で設定のファイルのディレクトリから読む。決めるのは設定の読み込み（`loadConfig`）の 1 か所である。

### 利用者への影響

- テンプレートの helper のうち、`camelCase`・`pascalCase`・`snakeCase`・`capitalize`・`join` は ssot-contracts の標準の helper の意味になる。`camelCase`・`pascalCase` は `.`・`_`・`-` を区切りに単語をつなぎ（従来は `-`・`_` の後の小文字だけを大文字にした）、`snakeCase` は `.` も `_` にする。`capitalize` は値の無い引数（`null` など）に空の文字列を出力する（従来は `NaN`）。区切りを省いた `{{join list}}` は `, ` で区切る。`length` は object の member の数を数え、文字列には 0 を返す（従来は文字列の長さ）。標準の helper（`inc`・`notEmpty`・`groupBy`・`filterByField`・`coalesce`・`defaultTo`・`typeOf`・`replace`・`concat`・`jsonBlock`・`yamlBlock`・`yamlFrontmatter`・`expand`・`not`）も使える。
- テンプレートの文脈は JSON の値として渡す。`extensionInfo` の `appliesTo`（従来は `Set`）は空の object になる。

- LLM の 4 command は `--adapter claude`・`--adapter openai` か `--show-prompt` を必須にする。`--adapter` を省いた実行（従来の既定の mock）と `--adapter mock`・`--adapter gemini` は、引数の誤り（終了コード 1）になる。

- docs/openapi.generated.yaml（と `init --openapi` が書く文書）の YAML の書式が変わる。引用符の要る文字列（`'200'` のような数の形の key、`$ref` の値など）を二重引用符で書く（従来は単一引用符）。文書の値は変わらない。commit 済みの生成したファイルは、次の `generate` で書き換わる。
- 生成の途中で失敗した module は、ファイルを 1 つも書かない（従来は失敗の前に作ったファイルを書いた）。`Written:`・`Unchanged:` の行は、書いたファイルと同じ内容のファイルだけを示す。
- outputs の `overwrite: false` の出力は、ファイルが既にある場合もテンプレートを描画する（描画の誤りは生成の失敗になる）。既にあるファイルは従来どおり変えない。
- lint の誤りと警告の並びは、Contract の規則の順になる（従来は operation の順）。各誤り・警告の内容と件数は変わらない。
- `deps`（一覧・`--graph`・`--impact`・`--who-depends-on`・`--validate`）は、`generate` と同じく、info と各 operation の `x-micro-contracts-depend-on` のうち `<module>.<service>.<method>` の形（`.` で区切った 3 つの部分）の宣言を、重複を除いて読む。従来は info の宣言だけを、形によらず読んでいた。operation だけに宣言した依存は一覧と影響範囲に現れ、3 つの部分でない宣言（例: `core.User`）は現れない。`dependsOn` に 3 つの部分でない依存を書いた設定は、`deps --validate` でも拒否する（`generate` は従来から拒否していた）。
- 公開の operation（`x-micro-contracts-published: true`）から到達する Schema の `$ref` が、この文書の部品（`#/components/<section>/<name>`）を指さない場合、従来の lint は `$ref '<値>' does not point at a component of this spec` の誤りで異常終了していた。lint はその `$ref` を辿らずに検査を続ける（`generate` は従来どおり、型の生成でその `$ref` を誤りにする）。
- `x-event` の `$ref` が `#/components/x-event-defs/constructor` のように JavaScript の object の継承した member の名前を指す場合、従来は存在する entry とみなしていた。lint は `components.x-event-defs` 自身の member だけを entry とみなし、`SCREEN_UNKNOWN_EVENT_REF` を報告する。
- `x-events`・`x-interactions` の要素が null の場合、従来の lint は TypeError で異常終了していた。lint は、その要素を名前（と type）の無い要素として `SCREEN_INVALID_EVENT`・`SCREEN_INVALID_INTERACTION` を報告する。
- 公開の operation の inline の Schema（名前の無い Schema）の `x-private` は、応答・request body・header・parameter の media type の `schema`・応答の media type の `x-stream-event`・header と parameter の `schema` の下を検査する。従来はこれらに加え、それらの下の任意の位置（例: `example` の中）の `schema` という名前の member の値も Schema として検査していた。

- 作業ディレクトリと異なるディレクトリの設定を `generate` に渡し、module の `openapi`・`overlays` を作業ディレクトリからの相対のパスで書いていた場合は、設定のファイルのディレクトリからの相対のパスに書き換える。`loadConfig` が返す設定の `openapi`・`overlays` は、作業ディレクトリから同じファイルを指すパスになる（設定が作業ディレクトリにある場合は書いたまま）。出力のパスと template のパスは従来どおり作業ディレクトリから読む。

- 設定の値の型の誤り（例: `modules.<名前>.openapi` が文字列でない、`modules` が mapping でない、`outputs.<ID>.condition` が `hasPublicEndpoints`・`hasOverlays`・`always` のいずれでもない）を、`Invalid configuration value(s):` の誤りとして拒否する。従来は検査せず、後の処理で失敗するか、値を無視していた。`validateConfigKeys` も同じ検査を行う。
- guardrails の設定の値の型の誤り（例: `allowed` が文字列の配列でない、`checks.<名前>.command` が無い、`gate` が 1〜5 でない）と、mapping でない設定（配列など）を `Invalid guardrails config: <path>` として拒否する。従来は mapping でない値（配列を除く）だけを拒否していた。
- overlay の文書・action の値の型の誤り（例: `target` が文字列でない）を `Overlay '<file>' is invalid at <位置>: <理由>` として拒否する。
- YAML の解析が厳格になる。重複したキー、文字列でないキー、JSON に無い値、複数の document を持つファイルは誤りである。空のファイルは `null` として読む。引用符の無い日付（`2024-01-01`）は文字列として読む（従来は js-yaml の日時の値として読み、`init --openapi` は `2024-01-01T00:00:00.000Z` と書いていた）。merge key（`<<`）は従来と同じく合成する。
- 外部の `$ref` の誤りの文言が、ssot-contracts の code と文言になる（例: `ref-unresolved: $ref #/components/schemas/Missing: not found in <path>`、`ref-conflict: …`、fragment の無い参照は `ref-format: …`、component でない位置への参照は `ref-outside-targets: …`）。誤りになる参照と終了コードは従来と同じである。
- 外部の `$ref` が指すファイルは、拡張子によらず YAML（JSON を含む）として読む。従来は `.yaml`・`.yml`・`.json` の外の拡張子のファイルを `Unsupported file format` として拒否していた。module の `openapi` のファイル自体の拡張子の検査は従来と同じである。
- overlay の衝突の文言が `Overlay collision: the overlay "<file>#/actions/<n>" lays at <operation と member の JSON Pointer> a value different from the one <先の overlay のパス> laid` になる（方針 `warn` の警告は先頭に `Warning: ` を付ける）。衝突の箇所と終了コードは従来と同じである。member の順だけが異なる 2 つの値は等しい値として扱い、衝突にしない（従来は JSON の文字列の比較で衝突にしていた）。
- operation の parameter・応答・media type・x-stream-event の値が null の文書と、文字列でない `$ref` の文書は、従来は TypeError（`Cannot read properties of null` など）で異常終了していた（foo-log-inc/micro-contracts#222「null・文字列でない $ref で TypeError」）。null の値は member の無い値として読み（null の x-stream-event は x-stream-event の無い誤り）、文字列でない `$ref` は、その値の JSON の文字列を示して `$ref '5' at GET /items must point at #/components/parameters/<name>.` のように誤りにする。
- `$ref` の名前が `constructor`・`toString` のような JavaScript の object の継承した member の名前の場合、従来はその member（関数）を部品として読んでいた（foo-log-inc/micro-contracts#223「constructor などの名前の $ref の誤データ」）。部品の無い参照として `does not resolve` の誤りにする。
- 公開の関数の非同期化（移行: 呼び出しに `await` を付ける）:
  - `resolveModuleConfig(moduleName, moduleConfig, defaults)` は `Promise<ResolvedModuleConfig>` を返す。引数の設定も検査し、形式の誤りを `loadConfig` と同じ文言で拒否する。
  - `micro-contracts/insight-provider` の `buildExternalInsight(projectRoot, options)` は `Promise<ExternalInsight>` を返す。
  - `lintSpec(spec, options)` は `Promise<LintResult>` を返す。
  - `generateTypes(spec)`・`generateSchemas(spec)` は `Promise<string>` を、`generateServiceInterfaces(spec, options)` は `Promise<Map<string, string>>` を返す。
  - `buildTemplateContext(spec, moduleName, options)` は `Promise<TemplateContext>` を返す。
  - `renderTemplate(templatePath, context, label)` と `generateExtensionInterfaces(extensionInfo)` は `Promise<string>` を返す。
  - `processOverlays(spec, overlayConfig, basePath)` は `Promise<OverlayResult>` を返す。
  - `extractDependencies(spec)` は `Promise<ModuleDependencies>` を返す。
- `expandPlaceholders` の export を削除した。`{module}`・`{Module}`・`{MODULE}` の置換は `resolveModuleConfig` が行う（置換の規則は同じ）。
- `resolveModuleConfig` の `outputs` は、無効にした output（`enabled: false`）を `defaults.outputs` で無効にした場合も含めずに返す（従来は module で無効にした場合だけ除き、`defaults` で無効にした output は `enabled: false` で返し、`output`・`template` の欠落を誤りにしていた）。生成するファイルは変わらない。
- TypeScript の型の差: `ModuleDefaults` の `contract.output`・`contractPublic.output` と `OutputConfig` の `output`・`template` が省略可能になった（設定の形式では従来から省略できる）。削除したキー（`docs`・`spectral`・`sharedModuleName`・`templates` など）が `unknown` 型の省略可能な member として現れる（値を書くと検査で拒否する）。
