import { supabaseAdmin } from '../supabase'
import { scrapeNews } from '../firecrawl'
import { analyzeNews } from '../ai'
import { sendDiscordNotification, sendAdminErrorNotification } from '../notification'
import { WatchUrl, CollectionSummary } from './types'
import crypto from 'crypto'

// コンテンツハッシュを生成
function generateContentHash(title: string, content?: string): string {
  const data = `${title}:${content || ''}`
  return crypto.createHash('sha256').update(data).digest('hex')
}

// 単一の監視URLを処理
async function processWatchUrl(
  watchUrl: WatchUrl & { artist: { name: string } }
): Promise<{ newsFound: number; newNews: number; tourNews: number; notificationsSent: number; skippedPastEvents: number }> {
  const result = { newsFound: 0, newNews: 0, tourNews: 0, notificationsSent: 0, skippedPastEvents: 0 }

  console.log(`[Collector] Processing: ${watchUrl.artist.name} - ${watchUrl.url}`)

  // Firecrawlでスクレイピング
  const newsItems = await scrapeNews(watchUrl.url)
  result.newsFound = newsItems.length

  for (const item of newsItems) {
    // 重複チェック（URLまたはコンテンツハッシュで判定）
    const contentHash = generateContentHash(item.title, item.content)

    // URLで重複チェック
    if (item.url) {
      const { data: existingByUrl } = await supabaseAdmin
        .from('news_items')
        .select('id')
        .eq('artist_id', watchUrl.artist_id)
        .eq('url', item.url)
        .single()

      if (existingByUrl) continue // URL重複はスキップ
    }

    // コンテンツハッシュで重複チェック
    const { data: existingByHash } = await supabaseAdmin
      .from('news_items')
      .select('id')
      .eq('artist_id', watchUrl.artist_id)
      .eq('content_hash', contentHash)
      .single()

    if (existingByHash) continue // ハッシュ重複はスキップ

    // publishedAtが明らかに過去（30日以上前）のニュースはAI分析をスキップ
    if (item.publishedAt) {
      const publishedDate = new Date(item.publishedAt)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      if (!isNaN(publishedDate.getTime()) && publishedDate < thirtyDaysAgo) {
        result.skippedPastEvents++
        console.log(`Skipped old news (published ${item.publishedAt}): ${item.title}`)
        continue
      }
    }

    result.newNews++

    // Claude APIでツアー判定
    const analysis = await analyzeNews(item.title, item.content, watchUrl.artist.name, item.publishedAt)

    // 過去のイベントはスキップ（保存しない）
    if (analysis.isPastEvent) {
      result.skippedPastEvents++
      console.log(`Skipped past event: ${item.title}`)
      continue
    }

    // DBに保存
    const { error: insertError } = await supabaseAdmin.from('news_items').insert({
      artist_id: watchUrl.artist_id,
      watch_url_id: watchUrl.id,
      title: item.title,
      content: item.content,
      url: item.url,
      published_at: item.publishedAt,
      is_tour_related: analysis.isTourRelated,
      tour_category: analysis.category,
      tour_details: analysis.tourDetails,
      ai_confidence: analysis.confidence,
      content_hash: contentHash,
    })

    if (insertError) {
      console.error('Failed to insert news item:', insertError)
      continue
    }

    // ツアー関連なら通知
    if (analysis.isTourRelated) {
      result.tourNews++
      try {
        await sendDiscordNotification(
          {
            title: item.title,
            url: item.url,
            artistName: watchUrl.artist.name,
            artistId: watchUrl.artist_id,
          },
          analysis
        )

        // 通知済みフラグを更新
        await supabaseAdmin
          .from('news_items')
          .update({ notified: true, notified_at: new Date().toISOString() })
          .eq('content_hash', contentHash)
          .eq('artist_id', watchUrl.artist_id)

        result.notificationsSent++
      } catch (error) {
        console.error('Failed to send notification:', error)
      }
    }
  }

  return result
}

// 全体の収集処理を実行
export async function runCollection(jobType: 'cron' | 'manual'): Promise<CollectionSummary> {
  const summary: CollectionSummary = {
    totalUrlsChecked: 0,
    totalNewsFound: 0,
    newNewsCount: 0,
    tourNewsCount: 0,
    notificationsSent: 0,
    skippedPastEvents: 0,
    errors: 0,
  }

  // エラー詳細を記録
  const errorUrls: { url: string; error: string }[] = []
  const disabledUrls: string[] = []

  // ログ開始
  const { data: log } = await supabaseAdmin
    .from('collection_logs')
    .insert({ job_type: jobType })
    .select()
    .single()

  // アクティブな監視URLを取得（is_cron_enabled=trueのアーティストのみ）
  const query = supabaseAdmin
    .from('artist_watch_urls')
    .select('*, artist:artists(*)')
    .eq('is_active', true)

  const { data: watchUrls, error: fetchError } = await query

  if (fetchError || !watchUrls) {
    console.error('Failed to fetch watch URLs:', fetchError)
    summary.errors++
    return summary
  }

  console.log(`[Collector] Found ${watchUrls.length} active watch URLs`)

  // cronの場合はis_cron_enabled=trueのアーティストのみ、手動の場合は全て処理
  const filteredUrls =
    jobType === 'cron'
      ? watchUrls.filter((url) => url.artist?.is_cron_enabled !== false)
      : watchUrls

  console.log(`[Collector] Processing ${filteredUrls.length} URLs (jobType: ${jobType})`)

  // 各URLを処理
  for (const watchUrl of filteredUrls) {
    summary.totalUrlsChecked++

    try {
      const result = await processWatchUrl(watchUrl as WatchUrl & { artist: { name: string } })
      summary.totalNewsFound += result.newsFound
      summary.newNewsCount += result.newNews
      summary.tourNewsCount += result.tourNews
      summary.notificationsSent += result.notificationsSent
      summary.skippedPastEvents += result.skippedPastEvents

      // 成功を記録
      await supabaseAdmin
        .from('artist_watch_urls')
        .update({
          last_checked_at: new Date().toISOString(),
          last_success_at: new Date().toISOString(),
          consecutive_errors: 0,
          last_error: null,
        })
        .eq('id', watchUrl.id)
    } catch (error) {
      summary.errors++
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      console.error(`Error processing ${watchUrl.url}:`, error)

      errorUrls.push({ url: watchUrl.url, error: errorMessage })

      // エラーを記録
      await supabaseAdmin
        .from('artist_watch_urls')
        .update({
          last_checked_at: new Date().toISOString(),
          last_error: errorMessage,
          consecutive_errors: (watchUrl.consecutive_errors || 0) + 1,
        })
        .eq('id', watchUrl.id)

      // 連続3回エラーなら自動無効化
      if ((watchUrl.consecutive_errors || 0) + 1 >= 3) {
        await supabaseAdmin.from('artist_watch_urls').update({ is_active: false }).eq('id', watchUrl.id)
        disabledUrls.push(watchUrl.url)
      }
    }
  }

  // ログ完了
  if (log) {
    await supabaseAdmin
      .from('collection_logs')
      .update({
        completed_at: new Date().toISOString(),
        total_urls_checked: summary.totalUrlsChecked,
        total_news_found: summary.totalNewsFound,
        new_news_count: summary.newNewsCount,
        tour_news_count: summary.tourNewsCount,
        notifications_sent: summary.notificationsSent,
        errors_count: summary.errors,
        details: errorUrls.length > 0 ? { errorUrls, disabledUrls } : null,
      })
      .eq('id', log.id)
  }

  // エラーがあれば管理者に通知
  if (errorUrls.length > 0) {
    try {
      await sendAdminErrorNotification({
        jobType,
        errorUrls,
        disabledUrls,
      })
    } catch (notifyError) {
      console.error('Failed to send admin error notification:', notifyError)
    }
  }

  return summary
}
