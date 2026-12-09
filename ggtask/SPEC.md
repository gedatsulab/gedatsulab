# カスタム Google Tasks PWA ＆ Muse 連携システム 仕様書 (SPEC.md)

## 1. システム概要とアーキテクチャ
Microsoft To Do 終了に伴う代替タスク管理システム。全デバイス（iOS / Windows / macOS）から同一データへ読み書きでき、本来の「期限」とは独立した「リマインド通知日時」を扱い、通知はすべて Meta Muse に集約する。

* **構成（3層アーキテクチャ）:**
  1. **フロントエンド（PWA）:** HTML / CSS / Vanilla JS（フレームワーク不使用または軽量構成）。GitHub 管理・Netlify ホスティング。
  2. **バックエンド（プロキシAPI）:** Google Apps Script（GAS）Webアプリ。OAuth ログイン画面を省くため、シークレットトークン認証を採用。
  3. **データベース（正データ / Single Source of Truth）:** Google Tasks API。
  4. **通知・AI操作:** Meta Muse（MCP コネクタ経由で Google Tasks を操作・監視）。※Google Calendar 連携は使用しない。

---

## 2. データスキーマ（Google Tasks 格納ルール）
Google Tasks 標準フィールドと詳細メモ欄（`notes`）を使い分け、「期限」と「通知日時」を分離保存する。

* `id`: Google Tasks が自動発行する不変のユニークID（Muse 側のリマインダー紐付け主キーとして使用）。
* `title`: タスク名（文字列）。
* `due`: 本来の締切日（ISO 8601 形式、例: `2026-12-20T00:00:00.000Z`）。未設定時は `null`。
* `parent`: サブタスクの場合の親タスク ID。
* `notes`: 以下の構造化フォーマットで保存する。
  * **リマインド通知日時が設定されている場合:** 1行目に必ず `[Remind: YYYY-MM-DD HH:mm]`（24時間表記・JST）を配置し、2行目以降に自由記述メモを格納する。
  * **リマインド通知日時が未設定（または解除）の場合:** `[Remind: ...]` 行を削除し、自由記述メモのみを格納する。
  * **重要制約:** `[Remind-Set:]` や `[Remind-Update:]` などの状態遷移タグは**使用しない**。タグは `[Remind: YYYY-MM-DD HH:mm]` の1種類のみとする。

---

## 3. GAS バックエンド仕様 (`Code.gs`)
Google Tasks Advanced Service (`Tasks`) を使用し、以下の REST 風 JSON API を提供する。

### 3.1 認証・セキュリティ
* リクエストパラメータまたはボディに含まれる `token` を、スクリプトプロパティ（`PropertiesService`）に保存した `API_SECRET_TOKEN` と照合し、不一致の場合は `401 Unauthorized` JSON を返す。
* CORS 対応のため、適切な JSON レスポンスヘッダを返す。

### 3.2 エンドポイント（`doGet` / `doPost`）
1. **タスク一覧取得 (`action: "list"`)**
   * 指定されたタスクリスト（未指定時は全リスト一覧＋デフォルトリストのタスク）を取得。
   * **必須フィルタ:** `showCompleted: false`, `showDeleted: false`, `showHidden: false` を指定し、PWA または Muse 側で完了・削除されたタスクは返却しない。
   * サブタスクの階層構造（`parent` と `position`）を保持したままフロントエンドへ返す。
2. **タスク新規作成 (`action: "create"`)**
   * `listId`, `title`, `due`, `remindAt`（任意）, `notes`（自由記述）, `parent`（任意）を受け取り、`remindAt` があれば `notes` 先頭に `[Remind: YYYY-MM-DD HH:mm]` を結合して `Tasks.Tasks.insert()` を実行。
3. **タスク更新 (`action: "update"`)**
   * `listId`, `taskId`, `title`, `due`, `remindAt`, `notes` を受け取り、`notes` 先頭の `[Remind: ...]` タグを最新の `remindAt` で上書き（空欄ならタグ行を除去）して `Tasks.Tasks.patch()` を実行。
4. **タスク完了 (`action: "complete"`)**
   * `status: "completed"` に更新する。
5. **タスク削除 (`action: "delete"`)**
   * `Tasks.Tasks.remove()` で完全削除する。

---

## 4. PWA フロントエンド仕様
iOS（Safari「ホーム画面に追加」）、Windows、macOS で快適に動作するレスポンシブ Web アプリ。

### 4.1 UI / UX 要件
* **デザイン基調:** ダークモード基調（夜間作業でも眩しくない低輝度配色）、シンプルでロゴ・装飾の少ない実用的UI。
* **下部固定クイック入力バー:** 画面最下部に常時固定配置し、スマホの片手操作で「タスク名」「期限（日付）」「通知日時（日付＋時刻）」を素早く入力して追加できること。
* **個別ピッカー:** 「本来の期限（Due）」と「リマインド通知日時（Remind）」は明確に別の入力欄として配置・編集できること。
* **リスト切替＆階層表示:** 上部にタスクリスト切替タブを配置し、タスク一覧は親タスクとサブタスクをインデント付きのツリー構造で表示する。各タスクカードには「期限バッジ」と「通知日時バッジ（`[Remind:]` がある場合）」を視覚的に区別して表示する。
* **設定画面（初回セットアップ）:** GAS の Web アプリ URL とシークレットトークンをブラウザの `localStorage` に保存・編集できるモーダルを備える（コード内へのハードコーディング禁止）。

### 4.2 Muse 連携ボタン
* ヘッダーに **「Muse連携」ボタン** を配置する（※現時点では未同期件数バッジは不要）。
* タップ時の動作:
  1. 現在表示中の未完了タスクから `[Remind: ...]` を持つタスク（または直近追加・変更タスク）を抽出し、Muse への即時同期指示プロンプトテキストを自動生成する。
  2. `navigator.clipboard.writeText()` でクリップボードへコピーし、画面上に「同期指示をコピーしました」のトースト通知を表示する。
  3. Muse の URL（設定画面で変更可能、デフォルトは Muse Web URL）を別タブ／アプリで開く。

### 4.3 キャッシュ制御とリアルタイム同期（重要）
* **API 通信のキャッシュ完全無効化:** GAS への `fetch` リクエストは必ず `cache: "no-store"` を指定し、Service Worker (`sw.js`) 内でも GAS ドメイン（`script.google.com` / `script.googleusercontent.com`）への通信はキャッシュせずネットワーク直通（Network Only）とする。
* **画面復帰時の自動リロード:** `document.addEventListener("visibilitychange", ...)` で画面がアクティブになった瞬間、および手動更新ボタン押下時にタスク一覧を再取得し、Muse 側で完了・削除されたタスクを即座に画面から消去する。
* **PWA 必須ファイル:** `manifest.json`、`sw.js`（静的アセットのみキャッシュ）、アイコン一式を完備すること。

---

## 5. ドキュメント出力要件（README.md）
Antigravity はコード一式とあわせて、以下の手順を記載した `README.md` を生成すること。
1. GAS プロジェクトの作成、Google Tasks API サービスの有効化、`API_SECRET_TOKEN` の設定、Web アプリとしてのデプロイ手順。
2. GitHub へのプッシュおよび Netlify でのデプロイ手順。
3. **Meta Muse 定期実行用プロンプト全文:**
   * Google Tasks コネクタから未完了タスクを読み取り専用で取得する指示。
   * 各タスクの `id` と `notes` 内の `[Remind: YYYY-MM-DD HH:mm]` を読み取り、Muse 自身の既存リマインダー（タイトルに `[TaskID: <id>]` を付与して管理）と突合し、「新規作成」「日時変更時の上書き更新」「完了・削除・タグ解除済みタスクの不要リマインダー削除」を冪等に実行するロジック。
   * 本日が `due`（本来の期限）のタスクを通知するロジック。