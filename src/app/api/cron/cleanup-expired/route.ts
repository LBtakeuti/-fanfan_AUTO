import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  // Cron認証
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const now = new Date().toISOString()

    const { data, error } = await supabaseAdmin
      .from('news_items')
      .delete()
      .lt('expires_at', now)
      .select('id')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const deletedCount = data?.length || 0
    console.log(`Cleanup: deleted ${deletedCount} expired news items`)

    return NextResponse.json({
      success: true,
      deletedCount,
    })
  } catch (error) {
    console.error('Cleanup cron failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
