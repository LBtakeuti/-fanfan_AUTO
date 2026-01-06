import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// 監視URL一覧取得
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const artistId = searchParams.get('artist_id')

  let query = supabaseAdmin
    .from('artist_watch_urls')
    .select('*, artist:artists(name)')
    .order('created_at', { ascending: false })

  if (artistId) {
    query = query.eq('artist_id', artistId)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// 監視URL登録
export async function POST(request: NextRequest) {
  const body = await request.json()

  // URLバリデーション
  try {
    const parsed = new URL(body.url)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return NextResponse.json({ error: 'Invalid URL protocol' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('artist_watch_urls')
    .insert({
      artist_id: body.artist_id,
      url: body.url,
      site_name: body.site_name,
      site_type: body.site_type || 'official',
      scrape_target: body.scrape_target || 'news',
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}
