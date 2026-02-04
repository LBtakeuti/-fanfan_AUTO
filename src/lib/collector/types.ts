export type Artist = {
  id: string
  name: string
  name_kana?: string
  image_url?: string
  created_at: string
  updated_at: string
}

export type WatchUrl = {
  id: string
  artist_id: string
  url: string
  site_name?: string
  site_type: string
  scrape_target: string
  is_active: boolean
  last_checked_at?: string
  last_success_at?: string
  last_error?: string
  consecutive_errors: number
  created_at: string
  updated_at: string
  // 結合時
  artist?: Artist
}

export type NewsItem = {
  id: string
  artist_id: string
  watch_url_id?: string
  title: string
  content?: string
  url?: string
  published_at?: string
  is_tour_related: boolean
  tour_category?: string
  tour_details?: Record<string, unknown>
  ai_confidence?: string
  notified: boolean
  notified_at?: string
  content_hash?: string
  created_at: string
  expires_at: string
}

export type CollectionLog = {
  id: string
  job_type: string
  started_at: string
  completed_at?: string
  total_urls_checked: number
  total_news_found: number
  new_news_count: number
  tour_news_count: number
  notifications_sent: number
  errors_count: number
  details?: Record<string, unknown>
  created_at: string
}

export type CollectionSummary = {
  totalUrlsChecked: number
  totalNewsFound: number
  newNewsCount: number
  tourNewsCount: number
  notificationsSent: number
  skippedPastEvents: number
  errors: number
}
