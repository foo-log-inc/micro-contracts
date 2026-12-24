# 静的 HTTP サーバー

OpenAPI と overlay から、経路の選択、入力の検査、前後のフック、ハンドラの呼び出しを行う関数を生成する。HTTP の解析と通信は Rust の hyper 1 が担う。起動、TLS、接続数の制限、圧縮、送信結果の記録はアプリケーション側で設定する。

既定の preset は各言語の標準のフレームワーク（Rust は axum）で、静的サーバーは `server: static` を指定した場合だけ生成する。CORS の事前確認は扱わないため、必要な場合は標準のフレームワークか前段で扱う。ファイル受信（`multipart/form-data`）は、`server` の指定によらず preset では扱わない。既定の preset は生成時に warning を出し、本文をフォームとしては読まない。静的サーバーは生成時に断る。必要な場合は従来の出力（README の Form Bodies）か、自分で書いた経路で受け取る。

## 設定

```yaml
defaults:
  outputs:
    backend:
      preset: rust
      server: static
      output: gen/{module}
      config:
        bodyLimit: 1048576
modules:
  example:
    openapi: api.yaml
    overlays: [overlay.yaml]
```

`server: static` は `preset: rust` でのみ使用できる。`server` を省略すると各言語の標準の preset を使う。本文の上限はバイト単位の正の整数で、既定は 1 MiB。静的出力以外での `bodyLimit` は生成時のエラーになる。

`backend.routes`、`backend.overlay`、`backend.validators` は親の設定を継承する。個別に指定した `template` が優先される。経路の描画時には [context v1](context-v1.md) の経路とフックから作った `staticPlan` を渡す。`server` と経路木は context v1 に保存しない。

### Rust の生成物

`routes::listen(listener, handler)` は Tokio の TCP listener と、要求を受けて応答を返す非同期関数を受け取る。Tokio の `net`、`rt`、`time` と hyper-util の `tokio` を有効にする。手動で Tokio runtime を構築する場合は `enable_all` で時計と I/O を有効にする（`#[tokio::main]` では既定で有効）。時計が無効な場合、タイマーの使用時に panic する。

接続ごとに TCP_NODELAY を設定し、設定に失敗しても処理を続ける。接続の受け付けに失敗した場合や個々の接続が時間切れになった場合も、`listen` は次の接続を受け付ける。

`listen` の future を止める（task の abort など）と、新しい接続は受け付けなくなる。受け付け済みの接続は別の task で動き続け、処理中の要求と同じ接続の続く要求に応答する。Tokio runtime を終了すると、処理中の要求は応答されずに接続が閉じる。処理中の要求の完了を待って停止する場合は、hyper の接続の `graceful_shutdown`（hyper-util の `server-graceful` と `http1` の `GracefulShutdown` で複数の接続をまとめて扱える）を使う自分の accept の処理から `routes::serve` を呼ぶ。

- `outputs.<key>.config.headerTimeoutSeconds` は header の読み取り時間を秒で指定する。1 以上の整数で、既定は 30 秒。keep-alive で次の要求を待つ時間にも適用する。前段のプロキシやロードバランサーが接続を再利用する場合は、その接続の待ち時間（idle timeout）より長く設定する。短いと、閉じた接続に要求が送られて失敗することがある。
- `outputs.<key>.config.headerLimit` は要求行と header を読む hyper のバッファ上限をバイト単位で指定する。8192 以上の整数で、既定は 65536（64 KiB）。まとめて届いた場合は設定値を超えて受け取ることがある。hyper が上限超過と判定すると 431 を返す。

Rust の静的出力では hyper 1、hyper-util、tokio、http-body-util、serde、serde_json、form_urlencoded、percent-encoding、regex を使用する。試験で使う依存版は `tests/rust/Cargo.lock` にある。生成した `http`、`routes`、`overlay`、`input`、`validators` をクレートのルートに置き、`routes::listen` に渡した handler から `routes::serve(&app, request)` を呼ぶ。接続を自分で管理する場合は、hyper のサービスから `routes::serve` を直接呼ぶ。サービスと前処理は axum の preset と同じ形で、要求を受け取らない。要求そのものは後処理の `Call` の `request` で参照する。フックとサービスの実装例は `tests/rust/static.rs` を参照する。

型付きハンドラでは、必須のスカラー欄だけで表現できる JSON オブジェクトを、生成した serde Visitor で構造体に直接復号する。重複キーは最後の値で確定し、追加のプロパティは契約に従って保持する。それ以外の本文では、入れ子のオブジェクトや配列の要素も、JSON 値から取り出すときに検査して型付きの値を組み立てる。複合制約などで部分木全体が必要な場合は、その部分木を先に検査する。

単値のヘッダー引数に同名のヘッダーが複数届いた場合、Rust の静的サーバーはその引数の検査時に 400 を返す。標準の Axum preset は先頭の値を使う。

## 経路の選択

引数のない経路は、パスに `%` がなければメソッドとパス全体で先に引く。次にメソッド別の木をたどる。固定区間、固定文字を伴う引数、引数だけの区間の順で試し、末端まで一致しなければ次の候補へ進む。複合区間は前の固定文字が長い順、次に後ろの固定文字が長い順に並べる。同順位の兄弟だけをその節で比較する。1 区間に複数の引数を置く形（`{a}-{b}`）は生成時のエラーになる。

| 要求・条件 | 動作 |
|---|---|
| `/items/a%2Fb` | 生のパスを区切ってから復号し、引数は `a/b` になる |
| `/%61bc` | 固定区間は復号した値で比較し、`/abc` に一致する |
| `POST /items/5:activate` | 生の区間で接尾辞が一致し、`/items/{id}:activate` の id は `5` になる |
| `POST /items/x%3Aactivate` | 生の区間に接尾辞がないので `/items/{id}` の id は `x:activate` になる |
| 末尾のスラッシュ、連続するスラッシュ、`.`、`..` | 補正や転送をしない。空の区間は引数に一致しない |
| `GET http://other/users/me` | パス部分を同じ規則で照合する |
| 壊れたパーセント符号化、不正な UTF-8 | 400 |
| `GET /users/me` と `POST /users/{id}` に対する `POST /users/me` | POST の引数経路に一致する |
| パスに一致するメソッドがない | パスが存在すれば 405。すべての一致候補から Allow を作り、GET があれば HEAD も含める。パスがなければ 404 |
| HEAD | GET と同じ処理を行い、応答本文を送らない |
| OPTIONS | パスが存在し宣言がなければ 405 |

優先順は既存の `planRoutes` と共有し、照合の分岐は言語ごとに生成する。Behavior Contracts で分岐も生成する案は、直列の条件で 1000 経路の生成に失敗した。分割すれば生成できたが、この方式は採用していない。

## 入力とフック

[試験用の overlay](../tests/fixtures/static-server/overlay.yaml) では session が cookie の sid を提供し、tenant がその値を受け取る。

| action の拡張 | 意味 |
|---|---|
| `x-micro-contracts-overlay-after: true` | 続行した前処理に対応する後処理を呼ぶ |
| `x-micro-contracts-overlay-provides` | 前処理が提供する値の schema |
| `x-micro-contracts-overlay-uses: [session]` | 同じ操作で先行する提供元をハンドラ名で指定する |

拡張は名前を持つ action だけに指定できる。同じキーの宣言は項目ごとにまとめ、異なる値は拒否する。同じ操作で同名の提供元が複数ある場合、参照先がない場合、後続の提供元を参照する場合は生成できない。既存の通常の preset ではこの 3 項目を使用できない。

1. 経路を選び、宣言順に各フックの引数を検査して前処理を呼ぶ。途中で応答を返したフックは自身で後片付けする。
2. 本文を読み、残りの引数、本文の種類、本文の内容の順に検査してハンドラを呼ぶ。引数や本文が不正なら 400 を返す。Rust の静的サーバーは空の本文では種類を検査せず、必須の場合だけ 400 を返す。本文がある場合、Content-Type が未指定、空文字、契約にない種類、または不正な形式なら 415 を返す。Content-Length が上限を超えていれば本文を読まずに 413 を返す。長さが不明なら読んだバイト数で判定する。読み切らずに応答した接続は閉じる。
3. 続行したフックの後処理を逆順に 1 回ずつ呼ぶ。途中応答、検査失敗、例外でも同じ。後処理は status と header を変更できる。前処理、ハンドラ、後処理の例外は 500 とし、残りの後処理を続ける。応答に例外や検査の詳細を含めない。
4. 応答を書き出す。Content-Length、Transfer-Encoding、Connection は書き出し側で決める。header 値に改行があれば 500 を返す。

同じ query 名の反復と同じ cookie 名の反復は別々に扱う。query と cookie に同じ名前を宣言する契約は従来どおり生成時に拒否する。`streamEvent` のある操作は静的出力に対応していない。

## 運用上の注意

- 前段のプロキシでパス文字列に基づいて認証や遮断を行う場合は、両者のパス解釈を一致させる。
- パス引数にはスラッシュ、`..`、NUL が入り得る。ファイル名などに使う前にハンドラで検査する。
- 404、405、壊れたパスによる 400 ではフックが動かない。全要求の記録や共通の応答 header は外側で扱う。
- HEAD は GET のフックを通る。メソッドで処理を分ける場合も両者を同じに扱う。
- 本文の送信に対するタイムアウトと接続数の上限は前段またはアプリケーションで設定する。接続を自分で管理して `routes::serve` を直接呼ぶ場合は、header のタイムアウトも自分で設定する。
- 本文の上限は 1 要求ごとに適用する。同時に処理する件数に応じてメモリが必要になる。
- CORS の事前確認は外側で応答する。対象の経路が存在する場合、未処理の OPTIONS は 405 になる。
- 署名付き Webhook など、元のバイト列を必要とする検証には対応していない。
- 接続が途切れると後処理を実行できない場合がある。必須の解放処理には defer、Drop、finally などを使う。
