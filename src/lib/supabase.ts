import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// サーバーサイド用（Service Role Key）
// 実行時に環境変数が必要
export const supabaseAdmin: SupabaseClient = (() => {
  if (!supabaseUrl || !supabaseServiceKey) {
    // ビルド時やテスト時は空のクライアントを返す
    if (process.env.NODE_ENV === 'production' && typeof window === 'undefined') {
      console.warn('Supabase environment variables not set')
    }
    // ダミークライアント（実際のAPIコールは失敗する）
    return createClient('https://placeholder.supabase.co', 'placeholder-key')
  }
  return createClient(supabaseUrl, supabaseServiceKey)
})()

// クライアントサイド用（Anon Key）
export const createSupabaseClient = () => {
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !anonKey) {
    throw new Error('Missing Supabase environment variables')
  }
  return createClient(supabaseUrl, anonKey)
}

// 環境変数が設定されているかチェック
export const isSupabaseConfigured = () => {
  return !!(supabaseUrl && supabaseServiceKey)
}
