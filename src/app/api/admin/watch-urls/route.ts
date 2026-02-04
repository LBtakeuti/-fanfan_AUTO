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

// 監視URL更新（有効/無効切り替え）
export async function PATCH(request: NextRequest) {
  const body = await request.json()

  if (!body.id) {
    return NextResponse.json({ error: 'Watch URL ID is required' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = {}
  if (body.is_active !== undefined) updateData.is_active = body.is_active
  if (body.site_name !== undefined) updateData.site_name = body.site_name

  const { data, error } = await supabaseAdmin
    .from('artist_watch_urls')
    .update(updateData)
    .eq('id', body.id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// 監視URL削除
export async function DELETE(request: NextRequest) {
  const body = await request.json()
  const id = body.id

  if (!id) {
    return NextResponse.json({ error: 'Watch URL ID is required' }, { status: 400 })
  }

  // 関連するニュースを削除
  const { error: newsError } = await supabaseAdmin
    .from('news_items')
    .delete()
    .eq('watch_url_id', id)

  if (newsError) {
    return NextResponse.json({ error: `Failed to delete related news: ${newsError.message}` }, { status: 500 })
  }

  const { error } = await supabaseAdmin
    .from('artist_watch_urls')
    .delete()
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
