'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCollection } from '@/contexts/CollectionContext'

type Stats = {
  artists: number
  watchUrls: number
  newsItems: number
  tourNews: number
}

type RecentLog = {
  id: string
  job_type: string
  started_at: string
  completed_at?: string
  total_urls_checked: number
  new_news_count: number
  tour_news_count: number
  notifications_sent: number
  errors_count: number
}

export default function Dashboard() {
  const { isCollecting, startCollection } = useCollection()
  const [stats, setStats] = useState<Stats>({ artists: 0, watchUrls: 0, newsItems: 0, tourNews: 0 })
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [artistsRes, urlsRes, newsRes, tourRes, logsRes] = await Promise.all([
          fetch('/api/admin/artists'),
          fetch('/api/admin/watch-urls'),
          fetch('/api/admin/news?limit=9999'),
          fetch('/api/admin/news?is_tour_related=true&limit=9999'),
          fetch('/api/admin/logs?limit=5'),
        ])

        const [artistsData, urlsData, newsData, tourData, logsData] = await Promise.all([
          artistsRes.json(),
          urlsRes.json(),
          newsRes.json(),
          tourRes.json(),
          logsRes.json(),
        ])

        setStats({
          artists: artistsData.data?.length || 0,
          watchUrls: urlsData.data?.length || 0,
          newsItems: newsData.data?.length || 0,
          tourNews: tourData.data?.length || 0,
        })
        setRecentLogs(logsData.data || [])
      } catch (error) {
        console.error('Failed to fetch stats:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [])

  const statCards = [
    { label: '登録アーティスト', value: stats.artists, href: '/artists', color: 'text-gray-900' },
    { label: '監視URL', value: stats.watchUrls, href: '/watch-urls', color: 'text-gray-900' },
    { label: '保存ニュース', value: stats.newsItems, href: '/news', color: 'text-blue-600' },
    { label: 'ツアー情報', value: stats.tourNews, href: '/news', color: 'text-purple-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
        <button
          onClick={startCollection}
          disabled={isCollecting}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isCollecting ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              収集中...
            </>
          ) : (
            '手動収集を実行'
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link key={card.label} href={card.href} className="block">
            <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow">
              <div className="p-5">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    {card.label}
                  </dt>
                  <dd className={`mt-1 text-3xl font-semibold ${card.color}`}>
                    {isLoading ? (
                      <span className="inline-block w-12 h-8 bg-gray-200 rounded animate-pulse" />
                    ) : (
                      card.value
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          最近のアクティビティ
        </h2>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 text-sm mb-3">
              まだアクティビティがありません
            </p>
            <Link href="/artists" className="text-indigo-600 hover:text-indigo-800 text-sm font-medium">
              アーティストを登録して始める →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      log.job_type === 'cron'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {log.job_type === 'cron' ? 'Cron' : '手動'}
                  </span>
                  <span className="text-sm text-gray-600">
                    {new Date(log.started_at).toLocaleString('ja-JP')}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-500">
                    新着 <span className="font-medium text-blue-600">{log.new_news_count}</span>
                  </span>
                  <span className="text-gray-500">
                    ツアー <span className="font-medium text-purple-600">{log.tour_news_count}</span>
                  </span>
                  <span className="text-gray-500">
                    通知 <span className="font-medium text-green-600">{log.notifications_sent}</span>
                  </span>
                  {log.errors_count > 0 && (
                    <span className="text-red-600 font-medium">
                      エラー {log.errors_count}
                    </span>
                  )}
                </div>
              </div>
            ))}
            <Link href="/logs" className="block text-center text-sm text-indigo-600 hover:text-indigo-800 pt-2">
              すべてのログを見る →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
