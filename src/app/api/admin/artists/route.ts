import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// アーティスト一覧取得
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('artists')
    .select('*')
    .order('name')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// アーティスト登録
export async function POST(request: NextRequest) {
  const body = await request.json()

  const { data, error } = await supabaseAdmin
    .from('artists')
    .insert({
      name: body.name,
      name_kana: body.name_kana,
      image_url: body.image_url,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// アーティスト更新
export async function PATCH(request: NextRequest) {
  const body = await request.json()

  if (!body.id) {
    return NextResponse.json({ error: 'Artist ID is required' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.name_kana !== undefined) updateData.name_kana = body.name_kana
  if (body.image_url !== undefined) updateData.image_url = body.image_url
  if (body.is_cron_enabled !== undefined) updateData.is_cron_enabled = body.is_cron_enabled

  const { data, error } = await supabaseAdmin
    .from('artists')
    .update(updateData)
    .eq('id', body.id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// アーティスト削除（関連データも削除）
export async function DELETE(request: NextRequest) {
  const body = await request.json()
  const id = body.id

  if (!id) {
    return NextResponse.json({ error: 'Artist ID is required' }, { status: 400 })
  }

  // 関連するニュースを削除
  const { error: newsError } = await supabaseAdmin
    .from('news_items')
    .delete()
    .eq('artist_id', id)

  if (newsError) {
    return NextResponse.json({ error: `Failed to delete news: ${newsError.message}` }, { status: 500 })
  }

  // 関連する監視URLを削除
  const { error: urlsError } = await supabaseAdmin
    .from('artist_watch_urls')
    .delete()
    .eq('artist_id', id)

  if (urlsError) {
    return NextResponse.json({ error: `Failed to delete watch URLs: ${urlsError.message}` }, { status: 500 })
  }

  // アーティストを削除
  const { error: artistError } = await supabaseAdmin
    .from('artists')
    .delete()
    .eq('id', id)

  if (artistError) {
    return NextResponse.json({ error: artistError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
