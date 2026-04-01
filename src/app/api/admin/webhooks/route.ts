import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// Webhook一覧取得
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('discord_webhooks')
    .select('*')
    .order('created_at')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// Webhook登録
export async function POST(request: NextRequest) {
  const body = await request.json()

  if (!body.label || !body.url || !body.webhook_type) {
    return NextResponse.json({ error: 'label, url, webhook_type are required' }, { status: 400 })
  }

  if (!body.url.startsWith('https://discord.com/api/webhooks/')) {
    return NextResponse.json({ error: '有効なDiscord Webhook URLを入力してください' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('discord_webhooks')
    .insert({
      label: body.label,
      url: body.url,
      webhook_type: body.webhook_type,
      is_active: true,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// Webhook更新（is_active トグル）
export async function PATCH(request: NextRequest) {
  const body = await request.json()

  if (!body.id) {
    return NextResponse.json({ error: 'Webhook ID is required' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = {}
  if (body.is_active !== undefined) updateData.is_active = body.is_active
  if (body.label !== undefined) updateData.label = body.label

  const { data, error } = await supabaseAdmin
    .from('discord_webhooks')
    .update(updateData)
    .eq('id', body.id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

// Webhook削除
export async function DELETE(request: NextRequest) {
  const body = await request.json()

  if (!body.id) {
    return NextResponse.json({ error: 'Webhook ID is required' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('discord_webhooks')
    .delete()
    .eq('id', body.id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
