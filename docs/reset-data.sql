-- ============================================================
-- fanfan-auto データクリア用SQL
-- 実行場所: Supabase ダッシュボード → SQL Editor
-- ============================================================
-- ⚠️  警告: このSQLを実行するとすべてのデータが削除されます。
--           テーブル定義・スキーマ・設定は変更されません。
--           実行前にバックアップが必要な場合はSupabaseの
--           「Backups」メニューから確認してください。
-- ============================================================

TRUNCATE TABLE
  artists,
  artist_watch_urls,
  news_items,
  collection_logs,
  discord_webhooks
RESTART IDENTITY CASCADE;
