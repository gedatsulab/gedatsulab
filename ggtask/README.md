# GGTask — カスタム Google Tasks PWA ＆ Meta Muse 連携システム

Google Tasks を単一の正データ（Single Source of Truth）とし、本来の「期限（Due）」と独立した「リマインド通知日時（Remind）」を扱えるダークモード PWA と、通知を Meta Muse へ集約するための Google Apps Script (GAS) プロキシ API です。

---

## 構成概要

1. **フロントエンド (`ggtask/`):** Vanilla HTML / CSS / JS 製 PWA（`localStorage` に接続設定を保存、シークレット直書きなし）
2. **バックエンド (`ggtask/gas/Code.gs`):** GAS Web アプリ（シークレットトークン認証＋Google Tasks Advanced Service）
3. **データベース:** Google Tasks API（`notes` 先頭行 `[Remind: YYYY-MM-DD HH:mm]` に JST 通知日時、続く行に `[Repeat: ...]` 繰り返し設定を格納）
4. **通知・AI 操作:** Meta Muse（Google Tasks コネクタは読み取り専用で使用。Google Calendar 連携は使用しません）

> **繰り返しタスク機能について:** 毎週（曜日指定）・毎月（日指定／月末）・毎月（第N曜日／最終曜日指定）に対応しています。GGTask 上でタスクを完了すると、JST 基準で次回の日時を計算した新しいタスクが自動作成されます（`[Remind: ...]` がある場合は 1 行目に維持されたまま次回日時へスライドします）。Google Tasks 公式アプリや Muse 側から直接完了した場合は次回タスクは生成されません。

---

## 1. GAS バックエンドの作成・設定・デプロイ手順

PWA は利用者が各自でデプロイした GAS Web アプリに接続して動作します。そのため公開アプリ上にあなたの Google アカウント情報やタスクデータが露出することはありません。

### 1.1 GAS プロジェクトの作成とコード貼り付け
1. [Google Apps Script](https://script.google.com/) を開き、「**新しいプロジェクト**」を作成します（プロジェクト名例: `GGTask API`）。
2. デフォルトの `コード.gs`（`Code.gs`）の中身をすべて削除し、[`gas/Code.gs`](./gas/Code.gs) の内容をそのまま貼り付けて保存します。
3. 必要に応じて左メニュー「プロジェクトの設定」から「`"appsscript.json"` マニフェスト ファイルをエディタで表示する」を有効化し、[`gas/appsscript.json`](./gas/appsscript.json) と同等の設定（特に `"timeZone": "Asia/Tokyo"`）になっているか確認してください。

### 1.2 Google Tasks API サービスの有効化
1. GAS エディタ左側の「**サービス**」横の「**＋**」をクリックします。
2. 一覧から **Google Tasks API** を選択します（識別子が `Tasks`、バージョンが `v1` であることを確認）。
3. 「**追加**」をクリックします。

### 1.3 `API_SECRET_TOKEN` の設定
1. 左メニューの歯車アイコン（**プロジェクトの設定**）を開きます。
2. 下部の「**スクリプト プロパティ**」セクションで「**スクリプト プロパティを追加**」をクリックします。
3. 以下を入力して保存します：
   - **プロパティ:** `API_SECRET_TOKEN`
   - **値:** 32文字以上のランダムな英数字文字列（パスワード生成ツール等で作成してください）

### 1.4 ウェブアプリとしてのデプロイ
1. 右上の「**デプロイ**」→「**新しいデプロイ**」をクリックします。
2. 種類の選択（歯車アイコン）から「**ウェブアプリ**」を選択します。
3. 以下のように設定します：
   - **説明:** 任意（例: `v1`）
   - **次のユーザーとして実行:** **自分**（ご自身の Google Tasks にアクセスするため）
   - **アクセスできるユーザー:** **全員**（PWA からのリクエストを受け付けるため。実際の認証は `API_SECRET_TOKEN` で行います）
4. 「**デプロイ**」をクリックし、初回のみ Google アカウントの承認画面（「このアプリは Google で確認されていません」が出た場合は「詳細」→「（プロジェクト名）に移動」）を許可します。
5. 表示された **ウェブアプリ URL**（`https://script.google.com/macros/s/.../exec`）を控えます。

> **コードを更新した場合の注意:** `Code.gs` を編集した後は、必ず「**デプロイ**」→「**デプロイを管理**」→ 鉛筆アイコン → バージョンを「**新バージョン**」にして「デプロイ」し直してください（保存だけでは本番 URL に反映されません）。

---

## 2. GitHub プッシュおよび Netlify デプロイ手順

### 2.1 本リポジトリ（`gedatsulab`）経由でデプロイする場合
ルートディレクトリの [`netlify.toml`](../netlify.toml) に `ggtask` のビルド手順が組み込まれており、公開用静的ファイル（`index.html`, `style.css`, `app.js`, `manifest.json`, `sw.js`, `icons/`）のみが `_site/ggtask/` に配信されます（`gas/` 配下は公開ビルドに含まれません）。

1. 変更をコミットして GitHub へプッシュします：
   ```bash
   git add .
   git commit -m "Add ggtask PWA and GAS proxy"
   git push origin main
   ```
2. Netlify 側で GitHub リポジトリが連携されていれば自動ビルド・デプロイが走り、`https://<your-site>.netlify.app/ggtask/` で公開されます。
3. Netlify にまだ接続していない場合は、Netlify ダッシュボードで **Add new site → Import an existing project** から対象リポジトリを選択するだけで、`netlify.toml` の設定（Build command / Publish directory: `_site`）が自動適用されます。

### 2.2 `ggtask/` 単体を別サイトとして Netlify にデプロイする場合
* ビルド不要の静的サイトのため、公開対象ファイル（`index.html`, `style.css`, `app.js`, `manifest.json`, `sw.js`, `icons/`）をまとめたフォルダを Netlify Drop へドラッグ＆ドロップするか、Base directory を `ggtask`・Publish directory を `.` に設定してデプロイしてください。

### 2.3 PWA への初期設定
1. Netlify デプロイ完了後、ブラウザで GGTask（例: `https://gedatsulab.netlify.app/ggtask/`）を開きます。
2. 自動表示される「**接続設定**」モーダルに以下を入力し、「**保存して接続確認**」を押します：
   - **GAS Web アプリ URL:** 手順 1.4 で取得した URL
   - **API シークレットトークン:** 手順 1.3 で設定した `API_SECRET_TOKEN`
   - **Meta Muse URL:** 初期値 `https://muse.ai/`（必要に応じて変更可能）

### 2.4 iOS Safari で「ホーム画面に追加」する手順
1. iPhone / iPad の Safari で公開 URL（`/ggtask/`）を開きます。
2. 下部の共有ボタン（四角に上矢印）をタップし、「**ホーム画面に追加**」を選択します。
3. ホーム画面から起動するとスタンドアロン PWA として動作し、タスクの追加・変更と別アプリから戻った際の自動リロードが快適に行えます。

---

## 3. Meta Muse 定期実行用プロンプト全文

Meta Muse の定期実行（スケジュールタスク / オートメーション）に以下をそのまま設定してください。

```text
あなたは私のタスク通知・リマインド管理担当です。
Google Tasks コネクタを使って現在の未完了タスク一覧を取得し、Meta Muse 側のリマインダーと照合して冪等に同期・通知してください。

# 厳守事項（重要）
1. Google Tasks に対しては「読み取り専用」として振る舞ってください。タスクの完了・削除・新規作成・title や notes の書き換えは絶対に行わないでください。
2. Google Tasks の notes 欄には [Remind: YYYY-MM-DD HH:mm] の1種類のタグのみが使用されています。[Remind-Set:] や [Remind-Update:] などの状態遷移タグを付けたり期待したりしないでください。
3. Google Calendar 連携は使用しません。リマインダーはすべて Meta Muse 自身のリマインダー機能で管理してください。
4. 時刻・日付の判定はすべて日本標準時（JST / Asia/Tokyo）基準・24時間表記で行ってください。

# 手順 1: Google Tasks の取得（読み取り専用）
- Google Tasks コネクタからすべてのタスクリスト内の「未完了」タスク（完了済み・削除済み・非表示を除く）を取得する。
- 各タスクから以下を読み取る：
  - `id`: Google Tasks の不変ユニークID
  - `title`: タスク名
  - `due`: 本来の締切日（存在する場合）
  - `notes`: 1行目が `[Remind: YYYY-MM-DD HH:mm]` 形式に一致する場合、その日時をリマインド予定日時（JST）として抽出する（一致しない場合はリマインド設定なしとみなす）。

# 手順 2: Muse リマインダーの冪等同期（[TaskID: <id>] で紐付け）
Muse 側のリマインダータイトルには必ず末尾または先頭に `[TaskID: <id>]` を含めて Google Tasks の `id` と一意に紐付けること。既存の Muse リマインダー一覧を取得し、以下のように突合する：

1. **新規作成:**
   - Google Tasks の未完了タスクに `[Remind: YYYY-MM-DD HH:mm]` が設定されており、対応する `[TaskID: <id>]` の Muse リマインダーが存在しない場合：
   - タスク名と `[TaskID: <id>]` を含むタイトルで、指定された `YYYY-MM-DD HH:mm` (JST) に Muse リマインダーを新規作成する。
   （※すでに現在時刻より過去の日時になっている場合は、即時通知またはスキップなど適切に処理し重複作成しないこと）

2. **上書き更新:**
   - 対応する `[TaskID: <id>]` の Muse リマインダーがすでに存在し、かつ Google Tasks 側の `[Remind: YYYY-MM-DD HH:mm]` の日時またはタスク名（`title`）が変更されている場合：
   - 新しいリマインダーを増やさず、既存の `[TaskID: <id>]` リマインダーを最新の日時・タイトルで上書き更新する。

3. **不要リマインダーの削除:**
   - Muse 側に `[TaskID: <id>]` を持つリマインダーが存在するが、その `<id>` のタスクが Google Tasks の未完了リストに存在しない（完了済みまたは削除済み）、あるいは `[Remind: ...]` タグが削除・解除されている場合：
   - その Muse リマインダーを削除する。

4. **変更なし:**
   - `[TaskID: <id>]` の日時とタイトルが一致している場合は何もしない（何度実行しても結果が同じになる冪等性を保つこと）。

# 手順 3: 本日が本来の期限（due）のタスク通知
- 取得した未完了タスクのうち、`due` の日付（JST 換算）が本日（YYYY-MM-DD）に一致するタスク、およびすでに期限を過ぎている（`due` < 本日）未完了タスクを確認する。
- 本日期限のタスクがある場合は、タスク名一覧と締切日をわかりやすくまとめて私へ通知する。
- ただし、同日内に直近の定期実行で同じタスク群をすでに通知済みであり、内容に変化がない場合は重複通知を控えること。
```
