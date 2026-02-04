'use client'

import { useState, useEffect } from 'react'

type CollectionLog = {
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
}

export default function LogsPage() {
  const [logs, setLogs] = useState<CollectionLog[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await fetch('/api/admin/logs')
        const data = await response.json()
        setLogs(data.data || [])
      } catch (error) {
        console.error('Failed to fetch logs:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchLogs()
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">収集ログ</h1>

      {/* PC: テーブル表示 */}
      <div className="hidden md:block bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                種別
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                開始日時
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                URL数
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                発見
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                新着
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ツアー
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                通知
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                エラー
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                  読み込み中...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                  ログがありません
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        log.job_type === 'cron'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {log.job_type === 'cron' ? 'Cron' : '手動'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(log.started_at).toLocaleString('ja-JP')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.total_urls_checked}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.total_news_found}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-medium">
                    {log.new_news_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-purple-600 font-medium">
                    {log.tour_news_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">
                    {log.notifications_sent}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {log.errors_count > 0 ? (
                      <span className="text-red-600 font-medium">
                        {log.errors_count}
                      </span>
                    ) : (
                      <span className="text-gray-400">0</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* モバイル: カード表示 */}
      <div className="md:hidden space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white shadow rounded-lg p-4 h-28 animate-pulse" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
            ログがありません
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="bg-white shadow rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    log.job_type === 'cron'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-green-100 text-green-800'
                  }`}
                >
                  {log.job_type === 'cron' ? 'Cron' : '手動'}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(log.started_at).toLocaleString('ja-JP')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-gray-50 rounded p-2">
                  <p className="text-xs text-gray-500">新着</p>
                  <p className="text-lg font-semibold text-blue-600">{log.new_news_count}</p>
                </div>
                <div className="bg-gray-50 rounded p-2">
                  <p className="text-xs text-gray-500">ツアー</p>
                  <p className="text-lg font-semibold text-purple-600">{log.tour_news_count}</p>
                </div>
                <div className="bg-gray-50 rounded p-2">
                  <p className="text-xs text-gray-500">通知</p>
                  <p className="text-lg font-semibold text-green-600">{log.notifications_sent}</p>
                </div>
              </div>
              {log.errors_count > 0 && (
                <p className="text-xs text-red-600 mt-2">
                  エラー: {log.errors_count}件
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
