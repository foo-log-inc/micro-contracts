# preset 用 context v1

preset の標準テンプレートと差し替えテンプレートは、同じ JSON 互換の値を受け取る。
従来の outputs は引き続き TemplateContext を受け取る。
公開する型は [契約から生成した型](../src/generated/composition/types.ts) を参照。

## 共通

- `contextVersion` は数値の 1、`moduleName` は設定のモジュール名。
- `schemas` は入力の `components.schemas` に相当する名前から Schema への表。
  Schema 内のローカル参照は保持する。再帰を展開しない。
- 言語別の識別子、型表記、URL 構築式は描画時に決める。
- 参照解決、Path Item 展開、lint、overlay 合成と事後条件の検査が済んだ入力を使う。
  入力ファイルの読み込み、経路の競合判定、フレームワークへの登録は投影の責務外。

## API 用 ContextV1

[入力](../tests/fixtures/context/api.yaml) と [overlay](../tests/fixtures/context/handlers.yaml) に対する
[期待値](../tests/fixtures/context/api.expected.yaml) が全体の例になる。

|項目|意味|
|---|---|
|routes|paths の記述順。同一 path では get、post、put、patch、delete の順。webhooks は含まない。HTTP の優先順位は経路判定で決める。|
|services|名前順。各要素の methods は出現順で重複を除いた service のメソッド名。|
|overlays|合成時の登録順。key は適用記録の識別子、name は handler 名、parameters はその handler に渡す宣言引数。|

各 route の `method` は小文字、`path` は元の OpenAPI 表記。明示した `operationId` を優先し、
省略時は既存の操作名を使う。`service` と `serviceMethod` は拡張の値、`published` は公開指定の真偽値。

`parameters` は Path Item と操作の引数を解決した列。同じ name と in の組は操作側を採用する。
in は path、query、cookie、header のいずれか。必須は required、型・既定値は schema で示す。
操作・overlay ともに `nullable: true` の単純な型には `type` 配列で `null` を加え、参照・合成や型指定がない場合は `anyOf` の独立した枝で `null` を許可する。各枝の制約は保持する。生成時に検査と同じ schema から `$ref`・`allOf`・`anyOf`・`oneOf`・`type` 配列を解決して変換型 kind、配列の要素型 itemKind（該当なしは空文字）、nullable を確定する。文字列を許す型は文字列を優先する。
`anyOf`・`oneOf` に型が決まらない枝があれば、その選択肢からは変換型を決めず、外側にも型指定がなければ変換しない。配列要素の判定では、配列を許さない枝を除く。
直接指定した既定値を hasDefault と defaultValue（省略時は false と null）で表す。style の既定は query・cookie が form、path・header が simple。effectiveExplode は明示値を優先し、省略時は form のみ true。
explode は明示時だけ保持する。本文がある場合の `body` には required と content がある。
`responses` の status は範囲や default を保持するため文字列。両方の content は mediaType、
任意の schema と streamEvent の列で、本文なしは空配列。

route の `overlays` は適用順の key の列。トップレベルの overlays を key で引く。
対象は合成結果で確定し、handler 名とマーカーの値を比較して再判定しない。
[静的 HTTP サーバー](static-server.md) の overlay には、後処理の有無 `after`、提供値の schema `provides`、先行する handler 名の列 `uses` を任意で指定できる。
`uses` は描画時の `staticPlan.operations[].hooks` でのみ操作ごとに提供元の key の列に変換する。
overlay の parameters も name と in の組で区別する。同名の query と header は宣言順に両方を保持する。
Fastify の本体 params には合成後の path・query・cookie を含める。overlay から追加した query・cookie も含み、overlay の header は含めない。
各 handler の直前にその引数のみを変換・検査する。すべて通った後で本文と残りの引数を処理する。

公開契約の対象は投影前に paths と webhooks の両方から決まる。
公開した webhook だけを持つ文書では、公開契約を出力し、routes は空になる。
公開の有無を routes の件数から判定しない。

## 画面用 ScreenContextV1

[入力](../tests/fixtures/context/screen.yaml) と [期待値](../tests/fixtures/context/screen.expected.yaml) を参照。
共通と画面の契約だけで生成できる。screens は x-screen-id のある GET ごとの配列。
viewModelSchema は x-view-model を優先し、指定がなければ 200 の JSON の Schema 参照から取得する。
requiresAuth は操作または継承元の security に匿名許可があれば false になる。

links は 200 のリンク、actions は同じ path の更新操作、interactions は画面内の操作。
リンク先の operationId が見つからない場合は targetRoute を空文字にする。
イベント種別の既定値は画面表示が screen_view、それ以外は user_action。
params を省略した画面表示とリンクでは、それぞれ自画面と遷移先の path 引数を補う。
明示した空の params は保持する。

## 共通試験

- [coercion.json](../tests/fixtures/context/coercion.json) は Ajv の coerceTypes が array、useDefaults が true のときの入力 in と変換結果 out。in の省略は欠落を表す。error は拒否、nonFinite は JSON で表せない数を文字列で表す。referenceOnly は言語ごとに数値範囲が異なるため、従来の TS での実測記録に限る。typedInt64・typedSafeInteger・bodyPython・bodyPhp は、言語と形（Rust の引数、Rust の本文、Python の本文、PHP の本文）ごとに受け取る整数の文字列で、拒否は null。
- [http.json](../tests/fixtures/context/http.json) は上記 API に送る method、url、cookie、headers、body と、選択する operationId、呼び出す順序 calls、変換後の params、応答 status の組。body は JSON 本文の生の文字列。session は sid が deny なら 401 を返し、ok なら続行する。tenant は整数の x-tenant を受け取る。posts は空配列を返し、ほかの service は 204 を返す。
- `npm test -- tests/composition/context.test.ts` は投影と生成した検査、既存の画面出力、Ajv の変換、Fastify の経路選択を照合する。HTTP 応答と handler の実行順は生成した各アプリで照合する。
