import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// アーティストに割り当て済みのWebhook一覧取得
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const artistId = searchParams.get('artist_id')

  if (!artistId) {
    return NextResponse.json({ error: 'artist_id is required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('artist_webhook_assignments')
    .select('id, webhook_id, discord_webhooks(id, label, is_active)')
    .eq('artist_id', artistId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// アーティストにWebhookを割り当て
export async function POST(request: NextRequest) {
  const body = await request.json()

  if (!body.artist_id || !body.webhook_id) {
    return NextResponse.json({ error: 'artist_id and webhook_id are required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('artist_webhook_assignments')
    .insert({ artist_id: body.artist_id, webhook_id: body.webhook_id })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'すでに割り当て済みです' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// アーティストからWebhook割り当てを削除
export async function DELETE(request: NextRequest) {
  const body = await request.json()

  if (!body.artist_id || !body.webhook_id) {
    return NextResponse.json({ error: 'artist_id and webhook_id are required' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('artist_webhook_assignments')
    .delete()
    .eq('artist_id', body.artist_id)
    .eq('webhook_id', body.webhook_id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
