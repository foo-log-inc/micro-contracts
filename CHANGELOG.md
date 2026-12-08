# 変更履歴

## 未公開

### 変更

- 設定のファイル（micro-contracts.config.yaml）・guardrails の設定のファイル・overlay の検査を、ssot-contracts の Contract（contracts/ の micro.config・micro.guardrails・micro.overlay）による検査に置き換えた。検査は ssot-contracts の `compile-behaviors --validators` が事前に生成した同期の検査（src/generated/behaviors/）で行う。未知のキー・削除したキー（移行の案内付き）・overlay の action の未知のキーと読まれない x-micro-contracts-* の拡張の文言は従来と同じである。
- YAML（と JSON）の読み込みを、js-yaml から ssot-contracts の YAML の解析（`ssot-contracts/check` の `parseYaml`）に置き換えた。設定・guardrails の設定・overlay・OpenAPI の文書と、外部の `$ref` が指すファイルが対象である。
- 設定と guardrails の設定の TypeScript の型（`MultiModuleConfig`・`ModuleConfig`・`ModuleDefaults`・`OutputConfig`・`ServerConfig`・`FrontendConfig`・`GuardrailsConfig` など）を、Contract から生成した型（src/generated/contract-types.ts）にした。名前は従来と同じである。

### 利用者への影響

- 設定の値の型の誤り（例: `modules.<名前>.openapi` が文字列でない、`modules` が mapping でない、`outputs.<ID>.condition` が `hasPublicEndpoints`・`hasOverlays`・`always` のいずれでもない）を、`Invalid configuration value(s):` の誤りとして拒否する。従来は検査せず、後の処理で失敗するか、値を無視していた。`validateConfigKeys` も同じ検査を行う。
- guardrails の設定の値の型の誤り（例: `allowed` が文字列の配列でない、`checks.<名前>.command` が無い、`gate` が 1〜5 でない）と、mapping でない設定（配列など）を `Invalid guardrails config: <path>` として拒否する。従来は mapping でない値（配列を除く）だけを拒否していた。
- overlay の文書・action の値の型の誤り（例: `target` が文字列でない）を `Overlay '<file>' is invalid at <位置>: <理由>` として拒否する。
- YAML の解析が厳格になる。重複したキー、文字列でないキー、JSON に無い値、複数の document を持つファイルは誤りである。空のファイルは `null` として読む。
- TypeScript の型の差: `ModuleDefaults` の `contract.output`・`contractPublic.output` と `OutputConfig` の `output`・`template` が省略可能になった（設定の形式では従来から省略できる）。削除したキー（`docs`・`spectral`・`sharedModuleName`・`templates` など）が `unknown` 型の省略可能な member として現れる（値を書くと検査で拒否する）。
