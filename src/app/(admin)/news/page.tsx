'use client'

import { useState, useEffect, useCallback } from 'react'
import { useToast } from '@/components/Toast'

type NewsItem = {
  id: string
  title: string
  url?: string
  is_tour_related: boolean
  tour_category?: string
  ai_confidence?: string
  notified: boolean
  published_at?: string
  created_at: string
  artist?: { name: string }
}

const PAGE_SIZE = 50

export default function NewsPage() {
  const [news, setNews] = useState<NewsItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'tour'>('all')
  const [isSelectMode, setIsSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isDeleting, setIsDeleting] = useState(false)
  const { showToast } = useToast()

  const fetchNews = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filter === 'tour') {
        params.set('is_tour_related', 'true')
      }
      params.set('limit', String(PAGE_SIZE))
      params.set('offset', String(page * PAGE_SIZE))
      const response = await fetch(`/api/admin/news?${params}`)
      const data = await response.json()
      setNews(data.data || [])
      setTotal(data.total || 0)
    } catch (error) {
      console.error('Failed to fetch news:', error)
    } finally {
      setIsLoading(false)
    }
  }, [filter, page])

  useEffect(() => {
    fetchNews()
  }, [fetchNews])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const handleFilterChange = (newFilter: 'all' | 'tour') => {
    setFilter(newFilter)
    setPage(0)
  }

  const toggleSelectMode = () => {
    setIsSelectMode(!isSelectMode)
    setSelectedIds(new Set())
  }

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedIds(newSelected)
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === news.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(news.map((item) => item.id)))
    }
  }

  const handleDelete = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`${selectedIds.size}件のニュースを削除しますか？`)) return

    setIsDeleting(true)
    try {
      const response = await fetch('/api/admin/news', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      })

      if (response.ok) {
        setSelectedIds(new Set())
        setIsSelectMode(false)
        fetchNews()
        showToast(`${selectedIds.size}件のニュースを削除しました`)
      } else {
        showToast('ニュースの削除に失敗しました', 'error')
      }
    } catch (error) {
      console.error('Failed to delete news:', error)
      showToast('ニュースの削除に失敗しました', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-'
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return '-'
    return d.toLocaleDateString('ja-JP')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">ニュース一覧</h1>
        <div className="flex gap-2">
          <button
            onClick={() => handleFilterChange('all')}
            className={`px-3 py-1 text-sm rounded-md ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            すべて
          </button>
          <button
            onClick={() => handleFilterChange('tour')}
            className={`px-3 py-1 text-sm rounded-md ${
              filter === 'tour'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            ツアー関連のみ
          </button>
        </div>
      </div>

      {/* 選択モードのコントロール */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={toggleSelectMode}
          className={`px-3 py-1 text-sm rounded-md ${
            isSelectMode
              ? 'bg-gray-800 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {isSelectMode ? '選択を解除' : '選択'}
        </button>
        {isSelectMode && (
          <>
            <button
              onClick={toggleSelectAll}
              className="px-3 py-1 text-sm rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              {selectedIds.size === news.length ? '全選択解除' : '全選択'}
            </button>
            <span className="text-sm text-gray-600">
              {selectedIds.size}件選択中
            </span>
            <button
              onClick={handleDelete}
              disabled={selectedIds.size === 0 || isDeleting}
              className="px-3 py-1 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDeleting ? '削除中...' : '削除'}
            </button>
          </>
        )}
        {total > 0 && (
          <span className="text-sm text-gray-500 ml-auto">
            全{total}件
          </span>
        )}
      </div>

      {/* PC: テーブル表示 */}
      <div className="hidden md:block bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {isSelectMode && (
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === news.length && news.length > 0}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </th>
              )}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                タイトル
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                アーティスト
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                分類
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                通知
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                公開日
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                取得日時
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={isSelectMode ? 8 : 7} className="px-6 py-4 text-center text-gray-500">
                  読み込み中...
                </td>
              </tr>
            ) : news.length === 0 ? (
              <tr>
                <td colSpan={isSelectMode ? 8 : 7} className="px-6 py-4 text-center text-gray-500">
                  ニュースがありません
                </td>
              </tr>
            ) : (
              news.map((item) => (
                <tr
                  key={item.id}
                  className={selectedIds.has(item.id) ? 'bg-indigo-50' : ''}
                >
                  {isSelectMode && (
                    <td className="px-4 py-4 w-10">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                  )}
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        {item.title}
                      </a>
                    ) : (
                      item.title
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.artist?.name || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.is_tour_related ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        {item.tour_category || 'ツアー'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        その他
                      </span>
                    )}
                    {item.ai_confidence && (
                      <span className="ml-1 text-xs text-gray-400">
                        ({item.ai_confidence})
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.notified ? (
                      <span className="text-green-600 text-sm">送信済み</span>
                    ) : (
                      <span className="text-gray-400 text-sm">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(item.published_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(item.created_at).toLocaleString('ja-JP')}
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
              <div key={i} className="bg-white shadow rounded-lg p-4 h-24 animate-pulse" />
            ))}
          </div>
        ) : news.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
            ニュースがありません
          </div>
        ) : (
          news.map((item) => (
            <div
              key={item.id}
              className={`bg-white shadow rounded-lg p-4 ${
                selectedIds.has(item.id) ? 'ring-2 ring-indigo-500' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                {isSelectMode && (
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    className="h-4 w-4 mt-1 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-500">{item.artist?.name}</span>
                    {item.is_tour_related ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        {item.tour_category || 'ツアー'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        その他
                      </span>
                    )}
                    {item.notified && (
                      <span className="text-green-600 text-xs">通知済</span>
                    )}
                  </div>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-indigo-600 hover:text-indigo-900 line-clamp-2"
                    >
                      {item.title}
                    </a>
                  ) : (
                    <p className="text-sm text-gray-900 line-clamp-2">{item.title}</p>
                  )}
                  <div className="flex gap-3 mt-1">
                    {item.published_at && (
                      <p className="text-xs text-gray-400">
                        公開: {formatDate(item.published_at)}
                      </p>
                    )}
                    <p className="text-xs text-gray-400">
                      取得: {new Date(item.created_at).toLocaleString('ja-JP')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ページネーション */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 0}
            className="px-3 py-1 text-sm rounded-md bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            前へ
          </button>
          <span className="text-sm text-gray-600">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= totalPages - 1}
            className="px-3 py-1 text-sm rounded-md bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            次へ
          </button>
        </div>
      )}
    </div>
  )
}
