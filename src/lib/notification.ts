import { TourAnalysis } from './ai'
import { withRetry } from './retry'
import { supabaseAdmin } from './supabase'

type NewsItem = {
  title: string
  url?: string
  artistName: string
  artistId: string
}

// DBからアクティブなadmin Webhook URLを取得
async function getWebhookUrls(type: 'admin'): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('discord_webhooks')
    .select('url')
    .eq('webhook_type', type)
    .eq('is_active', true)

  if (!error && data && data.length > 0) {
    return data.map((row: { url: string }) => row.url)
  }
  return []
}

async function postToWebhook(url: string, payload: object): Promise<void> {
  await withRetry(
    async () => {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After')
        const waitMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : 5000
        await new Promise((resolve) => setTimeout(resolve, waitMs))
        throw new Error('Discord rate limited')
      }

      if (!response.ok) {
        const error = await response.text()
        throw new Error(`Discord webhook error: ${error}`)
      }
    },
    {
      maxRetries: 3,
      onRetry: (error, attempt) => {
        console.warn(`Discord notification retry ${attempt}:`, error.message)
      },
    }
  )
}

// アーティストに割り当てられたWebhook URLを取得
async function getWebhookUrlsForArtist(artistId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('artist_webhook_assignments')
    .select('discord_webhooks!inner(url)')
    .eq('artist_id', artistId)
    .eq('discord_webhooks.is_active', true)
    .eq('discord_webhooks.webhook_type', 'notification')

  if (error || !data || data.length === 0) return []
  return data.flatMap((row: { discord_webhooks: { url: string } | { url: string }[] }) =>
    Array.isArray(row.discord_webhooks)
      ? row.discord_webhooks.map((w) => w.url)
      : [row.discord_webhooks.url]
  )
}

// Discord Webhookで通知を送信
export async function sendDiscordNotification(
  news: NewsItem,
  analysis: TourAnalysis
): Promise<void> {
  const urls = await getWebhookUrlsForArtist(news.artistId)

  if (urls.length === 0) {
    console.warn(`No Discord webhooks assigned to artist ${news.artistName}, skipping notification`)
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
    embed.fields.push({ name: '🎪 イベント', value: details.eventName })
  }
  if (details?.dates && details.dates.length > 0) {
    embed.fields.push({ name: '📅 日程', value: details.dates.join('\n') })
  }
  if (details?.venues && details.venues.length > 0) {
    embed.fields.push({ name: '📍 会場', value: details.venues.join('\n') })
  }
  if (details?.ticketInfo) {
    embed.fields.push({ name: '🎫 チケット', value: details.ticketInfo })
  }

  const payload = { embeds: [embed] }

  await Promise.all(urls.map((url) => postToWebhook(url, payload)))
}

// 管理者向けエラー通知
export async function sendAdminErrorNotification(params: {
  jobType: string
  errorUrls: { url: string; error: string }[]
  disabledUrls: string[]
}): Promise<void> {
  const urls = await getWebhookUrls('admin')

  if (urls.length === 0) {
    console.warn('No webhook URL configured for admin notifications')
    return
  }

  const fields: { name: string; value: string }[] = []

  if (params.errorUrls.length > 0) {
    const errorList = params.errorUrls
      .map((e) => `• ${e.url}\n  → ${e.error}`)
      .join('\n')
    fields.push({
      name: '⚠️ エラーが発生したURL',
      value: errorList.slice(0, 1024),
    })
  }

  if (params.disabledUrls.length > 0) {
    fields.push({
      name: '🚫 自動無効化されたURL',
      value: params.disabledUrls.map((u) => `• ${u}`).join('\n').slice(0, 1024),
    })
  }

  if (fields.length === 0) return

  const payload = {
    embeds: [
      {
        title: `🔴 収集エラー通知 (${params.jobType})`,
        color: 15158332, // 赤色
        fields,
        timestamp: new Date().toISOString(),
      },
    ],
  }

  await Promise.all(urls.map((url) => postToWebhook(url, payload)))
}
