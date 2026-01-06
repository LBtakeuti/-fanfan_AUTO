# ツアー情報自動収集機能 仕様書

## 1. 概要

### 1.1 目的
アイドル公式サイトのお知らせを自動収集し、ツアー・ライブ情報を検出した場合のみ通知する機能を提供する。

### 1.2 システム構成

| 項目 | 技術 |
|------|------|
| フロントエンド | Next.js (App Router) |
| バックエンド | Next.js API Routes |
| データベース | Supabase (PostgreSQL) |
| ホスティング | Vercel Pro |
| スクレイピング | Firecrawl API |
| AI解析 | Claude API (Anthropic) |
| 定期実行 | Vercel Cron Jobs |

### 1.3 ユーザー
管理者1名（シングルテナント）

---

## 2. アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                      トリガー                                │
│                                                             │
│   Vercel Cron Job          手動実行ボタン                    │
│   (毎日 9:00/21:00)        (管理画面)                        │
│         │                      │                            │
│         └──────────┬───────────┘                            │
│                    ▼                                        │
│         /api/cron/collect-news                              │
└─────────────────────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    収集処理                                  │
│                                                             │
│  1. artist_watch_urls から監視対象取得                       │
│  2. Firecrawl API でお知らせスクレイピング                   │
│  3. 新着判定（DB既存データと比較）                           │
│  4. Claude API でツアー情報判定                              │
│  5. DBに保存                                                │
│  6. ツアー関連なら通知送信                                   │
└─────────────────────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    通知                                      │
│                                                             │
│                   Discord Webhook                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. データベース設計

### 3.1 ER図

```
┌─────────────┐       ┌───────────────────┐       ┌─────────────┐
│  artists    │──1:N──│ artist_watch_urls │       │ news_items  │
└─────────────┘       └───────────────────┘       └─────────────┘
      │                        │                        │
      │                        └────────1:N─────────────┘
      │                                                 │
      └─────────────────────1:N─────────────────────────┘
```

### 3.2 テーブル定義

#### artists（アーティストマスタ）

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| id | uuid | PK, DEFAULT gen_random_uuid() | 主キー |
| name | text | NOT NULL | アーティスト名 |
| name_kana | text | | 検索用カナ |
| image_url | text | | アーティスト画像URL |
| created_at | timestamptz | DEFAULT now() | 作成日時 |
| updated_at | timestamptz | DEFAULT now() | 更新日時 |

#### artist_watch_urls（監視URLマスタ）

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| id | uuid | PK, DEFAULT gen_random_uuid() | 主キー |
| artist_id | uuid | FK → artists.id, ON DELETE CASCADE | アーティストID |
| url | text | NOT NULL | 監視対象URL |
| site_name | text | | サイト名（公式サイト等） |
| site_type | text | DEFAULT 'official' | サイト種別 |
| scrape_target | text | DEFAULT 'news' | 取得対象 |
| is_active | boolean | DEFAULT true | 有効フラグ |
| last_checked_at | timestamptz | | 最終チェック日時 |
| last_success_at | timestamptz | | 最終成功日時 |
| last_error | text | | 最終エラー内容 |
| consecutive_errors | int | DEFAULT 0 | 連続エラー回数 |
| created_at | timestamptz | DEFAULT now() | 作成日時 |
| updated_at | timestamptz | DEFAULT now() | 更新日時 |

**制約**: UNIQUE(artist_id, url)

#### news_items（取得ニュース）

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| id | uuid | PK, DEFAULT gen_random_uuid() | 主キー |
| artist_id | uuid | FK → artists.id, ON DELETE CASCADE | アーティストID |
| watch_url_id | uuid | FK → artist_watch_urls.id, ON DELETE SET NULL | 監視URL ID |
| title | text | NOT NULL | ニュースタイトル |
| content | text | | 本文 |
| url | text | | 詳細ページURL |
| published_at | timestamptz | | 公開日時 |
| is_tour_related | boolean | DEFAULT false | ツアー関連フラグ |
| tour_category | text | | カテゴリ（tour/live/festival等） |
| tour_details | jsonb | | ツアー詳細情報 |
| ai_confidence | text | | AI判定の確信度 |
| notified | boolean | DEFAULT false | 通知済みフラグ |
| notified_at | timestamptz | | 通知日時 |
| content_hash | text | | 重複防止用ハッシュ |
| created_at | timestamptz | DEFAULT now() | 作成日時 |
| expires_at | timestamptz | DEFAULT now() + interval '1 month' | 有効期限 |

**制約**: 
- UNIQUE(artist_id, url)
- UNIQUE(artist_id, title, published_at)

#### collection_logs（収集ログ）

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| id | uuid | PK, DEFAULT gen_random_uuid() | 主キー |
| job_type | text | NOT NULL | ジョブ種別（cron/manual） |
| started_at | timestamptz | DEFAULT now() | 開始日時 |
| completed_at | timestamptz | | 完了日時 |
| total_urls_checked | int | DEFAULT 0 | チェックURL数 |
| total_news_found | int | DEFAULT 0 | 発見ニュース数 |
| new_news_count | int | DEFAULT 0 | 新着ニュース数 |
| tour_news_count | int | DEFAULT 0 | ツアーニュース数 |
| notifications_sent | int | DEFAULT 0 | 通知送信数 |
| errors_count | int | DEFAULT 0 | エラー数 |
| details | jsonb | | 詳細情報 |
| created_at | timestamptz | DEFAULT now() | 作成日時 |

### 3.3 インデックス

```sql
CREATE INDEX idx_watch_urls_active ON artist_watch_urls(is_active);
CREATE INDEX idx_news_artist ON news_items(artist_id);
CREATE INDEX idx_news_tour ON news_items(is_tour_related);
CREATE INDEX idx_news_notified ON news_items(notified);
CREATE INDEX idx_news_created ON news_items(created_at DESC);
CREATE INDEX idx_news_expires ON news_items(expires_at);
```

### 3.4 自動削除（pg_cron）

```sql
-- 1ヶ月経過したニュースを毎日3:00 UTCに削除
SELECT cron.schedule(
  'delete-expired-news',
  '0 3 * * *',
  $$ DELETE FROM news_items WHERE expires_at < now() $$
);
```

---

## 4. API設計

### 4.1 エンドポイント一覧

| メソッド | パス | 認証 | 説明 |
|----------|------|------|------|
| GET | /api/cron/collect-news | Cron Secret | 定期収集実行 |
| POST | /api/admin/collect | 管理者 | 手動収集実行 |
| GET | /api/admin/artists | 管理者 | アーティスト一覧 |
| POST | /api/admin/artists | 管理者 | アーティスト登録 |
| GET | /api/admin/watch-urls | 管理者 | 監視URL一覧 |
| POST | /api/admin/watch-urls | 管理者 | 監視URL登録 |
| GET | /api/admin/news | 管理者 | ニュース一覧 |
| GET | /api/admin/logs | 管理者 | 収集ログ一覧 |

### 4.2 Cron Job エンドポイント

**GET /api/cron/collect-news**

リクエストヘッダー:
```
Authorization: Bearer {CRON_SECRET}
```

レスポンス:
```json
{
  "success": true,
  "summary": {
    "totalUrlsChecked": 5,
    "totalNewsFound": 23,
    "newNewsCount": 3,
    "tourNewsCount": 1,
    "notificationsSent": 1,
    "errors": 0
  }
}
```

### 4.3 手動収集エンドポイント

**POST /api/admin/collect**

レスポンス:
```json
{
  "success": true,
  "summary": { ... },
  "details": [
    {
      "artistName": "乃木坂46",
      "url": "https://www.nogizaka46.com/news/",
      "newsFound": 10,
      "newNews": 2,
      "tourNews": 1
    }
  ]
}
```

---

## 5. 処理フロー

### 5.1 収集処理フロー

```
開始
  │
  ▼
┌─────────────────────────────────┐
│ 1. 監視対象URL取得              │
│    WHERE is_active = true       │
└─────────────────────────────────┘
  │
  ▼ (各URLをループ)
┌─────────────────────────────────┐
│ 2. Firecrawl API でスクレイピング│
│    - extract() でニュース抽出   │
└─────────────────────────────────┘
  │
  ├── 失敗 → エラー記録 → 次のURLへ
  │
  ▼ 成功
┌─────────────────────────────────┐
│ 3. 新着判定                     │
│    - URL or タイトル+日付で重複判定│
└─────────────────────────────────┘
  │
  ▼ (新着のみ)
┌─────────────────────────────────┐
│ 4. Claude API でツアー判定      │
│    - isTourRelated: boolean     │
│    - tourDetails: {...}         │
└─────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────┐
│ 5. DBに保存                     │
│    INSERT INTO news_items       │
└─────────────────────────────────┘
  │
  ▼
  isTourRelated?
  │
  ├── No → 次のニュースへ
  │
  ▼ Yes
┌─────────────────────────────────┐
│ 6. 通知送信                     │
│    - LINE Notify                │
│    - Discord Webhook            │
└─────────────────────────────────┘
  │
  ▼
終了
```

### 5.2 AI判定ロジック

**入力**:
- ニュースタイトル
- ニュース本文（あれば）
- アーティスト名

**出力**:
```typescript
type TourAnalysis = {
  isTourRelated: boolean
  confidence: 'high' | 'medium' | 'low'
  category: 'tour' | 'live' | 'festival' | 'fanmeeting' | 'event' | null
  reason: string
  tourDetails: {
    eventName: string | null
    dates: string[]
    venues: string[]
    ticketInfo: string | null
  } | null
}
```

**判定基準**:
- ✅ ツアー関連: ツアー、ライブ、コンサート、ファンミーティング、握手会、イベント
- ❌ 非ツアー: グッズ情報、TV出演、CD発売、配信、メディア出演

---

## 6. ディレクトリ構成

```
/app
├── api/
│   ├── cron/
│   │   └── collect-news/
│   │       └── route.ts
│   └── admin/
│       ├── collect/route.ts
│       ├── artists/route.ts
│       ├── watch-urls/route.ts
│       ├── news/route.ts
│       └── logs/route.ts
│
├── (admin)/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── artists/page.tsx
│   ├── watch-urls/page.tsx
│   ├── news/page.tsx
│   └── logs/page.tsx
│
└── lib/
    ├── supabase.ts
    ├── firecrawl.ts
    ├── claude.ts
    ├── notification.ts
    └── collector/
        ├── index.ts
        ├── scraper.ts
        ├── analyzer.ts
        └── types.ts
```

---

## 7. コード設計原則

本システムは以下のクリーンコード原則を遵守する。

### 7.1 簡潔性（KISS）

```typescript
// ✅ Good: 1関数1責務
async function scrapeNews(url: string): Promise<NewsItem[]> { ... }
async function analyzeNews(item: NewsItem): Promise<TourAnalysis> { ... }
async function saveNews(item: NewsItem): Promise<void> { ... }
async function sendNotification(item: NewsItem): Promise<void> { ... }

// ❌ Bad: 1関数で全部やる
async function processEverything(url: string): Promise<void> { ... }
```

### 7.2 命名規則

```typescript
// ✅ Good: 意図が明確
const watchUrls = await getActiveWatchUrls()
const isTourRelated = analysis.isTourRelated
const newNewsItems = filterNewItems(allNews)

// ❌ Bad: 略語・曖昧
const urls = await getUrls()
const flag = analysis.isTourRelated
const items = filter(news)
```

### 7.3 早期リターン

```typescript
// ✅ Good: 早期リターンでネストを減らす
async function processNewsItem(item: NewsItem) {
  const existing = await findExisting(item)
  if (existing) return // 既存はスキップ

  const analysis = await analyzeNews(item)
  await saveNews(item, analysis)

  if (!analysis.isTourRelated) return // ツアー関連でなければ終了

  await sendNotification(item, analysis)
}

// ❌ Bad: 深いネスト
async function processNewsItem(item: NewsItem) {
  const existing = await findExisting(item)
  if (!existing) {
    const analysis = await analyzeNews(item)
    await saveNews(item, analysis)
    if (analysis.isTourRelated) {
      await sendNotification(item, analysis)
    }
  }
}
```

### 7.4 セキュリティ

```typescript
// 入力値検証
function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}

// 環境変数からシークレット取得（ハードコードしない）
const apiKey = process.env.FIRECRAWL_API_KEY
if (!apiKey) throw new Error('FIRECRAWL_API_KEY is required')

// Cron認証
const authHeader = request.headers.get('authorization')
if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

### 7.5 エラーハンドリング

```typescript
// 各URL処理でエラーを個別にキャッチし、他のURLの処理を継続
for (const watchUrl of watchUrls) {
  try {
    await processWatchUrl(watchUrl)
    await updateLastSuccess(watchUrl.id)
  } catch (error) {
    await recordError(watchUrl.id, error)
    // 次のURLの処理を継続
  }
}
```

---

## 8. 環境変数

| 変数名 | 必須 | 説明 |
|--------|------|------|
| NEXT_PUBLIC_SUPABASE_URL | ✅ | Supabase URL |
| SUPABASE_SERVICE_ROLE_KEY | ✅ | Supabase サービスロールキー |
| FIRECRAWL_API_KEY | ✅ | Firecrawl APIキー |
| ANTHROPIC_API_KEY | ✅ | Claude APIキー |
| CRON_SECRET | ✅ | Cron認証用シークレット |
| DISCORD_WEBHOOK_URL | ✅ | Discord Webhook URL |

---

## 9. Vercel設定

### 9.1 vercel.json

```json
{
  "crons": [
    {
      "path": "/api/cron/collect-news",
      "schedule": "0 9,21 * * *"
    }
  ]
}
```

### 9.2 Cron実行スケジュール

| 時刻 (UTC) | 時刻 (JST) | 説明 |
|------------|------------|------|
| 0:00 | 9:00 | 朝の収集 |
| 12:00 | 21:00 | 夜の収集 |

---

## 10. 通知フォーマット

### 10.1 Discord Embed

```json
{
  "embeds": [{
    "title": "🎤 乃木坂46 - ツアー情報",
    "description": "全国ツアー2025開催決定",
    "color": 16738411,
    "fields": [
      { "name": "🎪 イベント", "value": "乃木坂46 全国ツアー2025" },
      { "name": "📅 日程", "value": "2025-03-01\n2025-03-02" },
      { "name": "📍 会場", "value": "東京ドーム\n大阪城ホール" }
    ],
    "url": "https://www.nogizaka46.com/news/xxxxx"
  }]
}
```

---

## 11. 運用・監視

### 11.1 エラー監視

- **連続エラー**: `consecutive_errors >= 3` で監視URLを自動無効化
- **ログ確認**: `collection_logs` テーブルで実行履歴を確認

### 11.2 コスト管理

| サービス | 無料枠 | 従量課金 |
|----------|--------|----------|
| Firecrawl | 500クレジット/月 | $19/月〜 |
| Claude API | なし | トークン課金 |
| Vercel Pro | Cron無制限 | $20/月 |

### 11.3 コスト最適化

1. **新着のみAI解析**: 既存ニュースはスキップ
2. **キーワード事前フィルタ**: 明らかに非ツアーはAI呼び出しスキップ
3. **バッチ処理**: 複数ニュースを1リクエストで処理

---

## 改訂履歴

| 日付 | バージョン | 内容 |
|------|------------|------|
| 2025-01-XX | 1.0 | 初版作成 |
