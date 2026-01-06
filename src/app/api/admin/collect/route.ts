import { NextResponse } from 'next/server'
import { runCollection } from '@/lib/collector'

export async function POST() {
  try {
    const summary = await runCollection('manual')

    return NextResponse.json({
      success: true,
      summary,
    })
  } catch (error) {
    console.error('Manual collection failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
