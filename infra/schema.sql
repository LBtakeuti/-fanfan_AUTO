-- アーティストマスタ
CREATE TABLE IF NOT EXISTS public.artists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_kana text,
  image_url text,
  is_cron_enabled boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 監視URLマスタ
CREATE TABLE IF NOT EXISTS public.artist_watch_urls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid REFERENCES public.artists(id) ON DELETE CASCADE,
  url text NOT NULL,
  site_name text,
  site_type text DEFAULT 'official',
  scrape_target text DEFAULT 'news',
  is_active boolean DEFAULT true,
  last_checked_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  consecutive_errors int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(artist_id, url)
);

-- 取得ニュース
CREATE TABLE IF NOT EXISTS public.news_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid REFERENCES public.artists(id) ON DELETE CASCADE,
  watch_url_id uuid REFERENCES public.artist_watch_urls(id) ON DELETE SET NULL,
  title text NOT NULL,
  content text,
  url text,
  published_at timestamptz,
  is_tour_related boolean DEFAULT false,
  tour_category text,
  tour_details jsonb,
  ai_confidence text,
  notified boolean DEFAULT false,
  notified_at timestamptz,
  content_hash text,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT now() + interval '1 month',
  UNIQUE(artist_id, url),
  UNIQUE(artist_id, title, published_at)
);

-- 収集ログ
CREATE TABLE IF NOT EXISTS public.collection_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type text NOT NULL,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  total_urls_checked int DEFAULT 0,
  total_news_found int DEFAULT 0,
  new_news_count int DEFAULT 0,
  tour_news_count int DEFAULT 0,
  notifications_sent int DEFAULT 0,
  errors_count int DEFAULT 0,
  details jsonb,
  created_at timestamptz DEFAULT now()
);

-- Discord Webhook設定
CREATE TABLE IF NOT EXISTS public.discord_webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  url text NOT NULL,
  webhook_type text NOT NULL CHECK (webhook_type IN ('notification', 'admin')),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- アーティスト-Webhook割り当て（中間テーブル）
CREATE TABLE IF NOT EXISTS public.artist_webhook_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  webhook_id uuid NOT NULL REFERENCES public.discord_webhooks(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(artist_id, webhook_id)
);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_watch_urls_active ON artist_watch_urls(is_active);
CREATE INDEX IF NOT EXISTS idx_news_artist ON news_items(artist_id);
CREATE INDEX IF NOT EXISTS idx_news_tour ON news_items(is_tour_related);
CREATE INDEX IF NOT EXISTS idx_news_notified ON news_items(notified);
CREATE INDEX IF NOT EXISTS idx_news_created ON news_items(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_expires ON news_items(expires_at);

-- 自動削除（pg_cronが有効な場合）
-- SELECT cron.schedule(
--   'delete-expired-news',
--   '0 3 * * *',
--   $$ DELETE FROM news_items WHERE expires_at < now() $$
-- );
