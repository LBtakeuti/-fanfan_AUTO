import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// ダッシュボード統計を効率的に取得
export async function GET() {
  const [artists, watchUrls, newsItems, tourNews] = await Promise.all([
    supabaseAdmin.from('artists').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('artist_watch_urls').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('news_items').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('news_items').select('*', { count: 'exact', head: true }).eq('is_tour_related', true),
  ])

  return NextResponse.json({
    data: {
      artists: artists.count || 0,
      watchUrls: watchUrls.count || 0,
      newsItems: newsItems.count || 0,
      tourNews: tourNews.count || 0,
    },
  })
}
