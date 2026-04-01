import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const body = await request.json()

  if (!body.url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 })
  }

  try {
    const response = await fetch(body.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [
          {
            title: '✅ Fanfan Auto - テスト通知',
            description: 'Webhookの接続テストです。このメッセージが届いていれば設定は正常です。',
            color: 5763719, // 緑色
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    })

    if (response.status === 204 || response.ok) {
      return NextResponse.json({ success: true })
    }

    const errorText = await response.text()
    return NextResponse.json({ error: `Discord error: ${errorText}` }, { status: 400 })
  } catch (error) {
    return NextResponse.json(
      { error: `接続エラー: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    )
  }
}
