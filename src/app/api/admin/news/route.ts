import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// ニュース一覧取得
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const artistId = searchParams.get('artist_id')
  const isTourRelated = searchParams.get('is_tour_related')
  const limit = parseInt(searchParams.get('limit') || '50', 10)
  const offset = parseInt(searchParams.get('offset') || '0', 10)

  let query = supabaseAdmin
    .from('news_items')
    .select('*, artist:artists(name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (artistId) {
    query = query.eq('artist_id', artistId)
  }

  if (isTourRelated !== null) {
    query = query.eq('is_tour_related', isTourRelated === 'true')
  }

  const { data, count, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data, total: count })
}

// ニュース削除（複数対応）
export async function DELETE(request: NextRequest) {
  const body = await request.json()
  const ids: string[] = body.ids

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: 'IDs are required' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('news_items')
    .delete()
    .in('id', ids)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, deletedCount: ids.length })
}
