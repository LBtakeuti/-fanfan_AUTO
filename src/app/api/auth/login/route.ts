import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

async function createSession(secret: string): Promise<string> {
  const payload = btoa(
    JSON.stringify({
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7日間
    })
  )

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  const signature = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')

  return `${payload}.${signature}`
}

export async function POST(request: NextRequest) {
  const { email, password } = await request.json()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY
  const secret = process.env.CRON_SECRET

  if (!supabaseUrl || !supabaseAnonKey || !secret) {
    return NextResponse.json({ error: 'Auth not configured' }, { status: 500 })
  }

  // Supabase Auth でメール+パスワード認証
  const supabase = createClient(supabaseUrl, supabaseAnonKey)
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return NextResponse.json(
      { error: 'メールアドレスまたはパスワードが正しくありません' },
      { status: 401 }
    )
  }

  const session = await createSession(secret)

  const response = NextResponse.json({ success: true })
  response.cookies.set('admin_session', session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7日間
    path: '/',
  })

  return response
}
