import { TourAnalysis } from './claude'

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL

type NewsItem = {
  title: string
  url?: string
  artistName: string
}

// Discord Webhookで通知を送信
export async function sendDiscordNotification(
  news: NewsItem,
  analysis: TourAnalysis
): Promise<void> {
  if (!DISCORD_WEBHOOK_URL) {
    console.warn('DISCORD_WEBHOOK_URL is not set, skipping notification')
    return
  }

  const categoryEmoji: Record<string, string> = {
    tour: '🎤',
    live: '🎵',
    festival: '🎪',
    fanmeeting: '🤝',
    event: '🎉',
  }

  const emoji = analysis.category ? categoryEmoji[analysis.category] || '📢' : '📢'
  const details = analysis.tourDetails

  const embed = {
    title: `${emoji} ${news.artistName} - ツアー情報`,
    description: news.title,
    color: 16738411, // オレンジ色
    fields: [] as { name: string; value: string; inline?: boolean }[],
    url: news.url,
    timestamp: new Date().toISOString(),
  }

  if (details?.eventName) {
    embed.fields.push({
      name: '🎪 イベント',
      value: details.eventName,
    })
  }

  if (details?.dates && details.dates.length > 0) {
    embed.fields.push({
      name: '📅 日程',
      value: details.dates.join('\n'),
    })
  }

  if (details?.venues && details.venues.length > 0) {
    embed.fields.push({
      name: '📍 会場',
      value: details.venues.join('\n'),
    })
  }

  if (details?.ticketInfo) {
    embed.fields.push({
      name: '🎫 チケット',
      value: details.ticketInfo,
    })
  }

  const response = await fetch(DISCORD_WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      embeds: [embed],
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Discord webhook error: ${error}`)
  }
}
