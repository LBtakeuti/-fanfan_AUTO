'use client'

import { useState, useEffect } from 'react'
import { useToast } from '@/components/Toast'

type WatchUrl = {
  id: string
  artist_id: string
  url: string
  site_name?: string
  is_active: boolean
  last_checked_at?: string
  last_error?: string
  consecutive_errors: number
  artist?: { name: string }
}

type Artist = {
  id: string
  name: string
}

export default function WatchUrlsPage() {
  const [watchUrls, setWatchUrls] = useState<WatchUrl[]>([])
  const [artists, setArtists] = useState<Artist[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<WatchUrl | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [newUrl, setNewUrl] = useState({
    artist_id: '',
    url: '',
    site_name: '',
  })
  const { showToast } = useToast()

  const fetchData = async () => {
    try {
      const [urlsRes, artistsRes] = await Promise.all([
        fetch('/api/admin/watch-urls'),
        fetch('/api/admin/artists'),
      ])
      const [urlsData, artistsData] = await Promise.all([
        urlsRes.json(),
        artistsRes.json(),
      ])
      setWatchUrls(urlsData.data || [])
      setArtists(artistsData.data || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsAdding(true)

    try {
      const response = await fetch('/api/admin/watch-urls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUrl),
      })

      if (response.ok) {
        setNewUrl({ artist_id: '', url: '', site_name: '' })
        fetchData()
        showToast('監視URLを追加しました')
      } else {
        showToast('監視URLの追加に失敗しました', 'error')
      }
    } catch (error) {
      console.error('Failed to add watch URL:', error)
      showToast('監視URLの追加に失敗しました', 'error')
    } finally {
      setIsAdding(false)
    }
  }

  const toggleActive = async (url: WatchUrl) => {
    try {
      const response = await fetch('/api/admin/watch-urls', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: url.id, is_active: !url.is_active }),
      })

      if (response.ok) {
        setWatchUrls(
          watchUrls.map((u) =>
            u.id === url.id ? { ...u, is_active: !u.is_active } : u
          )
        )
        showToast(`監視を${!url.is_active ? '有効' : '無効'}にしました`)
      } else {
        showToast('状態の変更に失敗しました', 'error')
      }
    } catch (error) {
      console.error('Failed to toggle active:', error)
      showToast('状態の変更に失敗しました', 'error')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return

    setIsDeleting(true)
    try {
      const response = await fetch('/api/admin/watch-urls', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      })

      if (response.ok) {
        setDeleteTarget(null)
        fetchData()
        showToast('監視URLを削除しました')
      } else {
        showToast('監視URLの削除に失敗しました', 'error')
      }
    } catch (error) {
      console.error('Failed to delete watch URL:', error)
      showToast('監視URLの削除に失敗しました', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">監視URL管理</h1>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          新規監視URL登録
        </h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={newUrl.artist_id}
              onChange={(e) =>
                setNewUrl({ ...newUrl, artist_id: e.target.value })
              }
              className="rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              required
            >
              <option value="">アーティストを選択</option>
              {artists.map((artist) => (
                <option key={artist.id} value={artist.id}>
                  {artist.name}
                </option>
              ))}
            </select>
            <input
              type="url"
              placeholder="監視URL（https://...）"
              value={newUrl.url}
              onChange={(e) => setNewUrl({ ...newUrl, url: e.target.value })}
              className="rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              required
            />
            <input
              type="text"
              placeholder="サイト名（任意）"
              value={newUrl.site_name}
              onChange={(e) =>
                setNewUrl({ ...newUrl, site_name: e.target.value })
              }
              className="rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={isAdding || artists.length === 0}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
          >
            {isAdding ? '追加中...' : '追加'}
          </button>
        </form>
        {artists.length === 0 && (
          <p className="mt-2 text-sm text-amber-600">
            先にアーティストを登録してください
          </p>
        )}
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                アーティスト
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                URL
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                状態
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                最終チェック
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                  読み込み中...
                </td>
              </tr>
            ) : watchUrls.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                  監視URLが登録されていません
                </td>
              </tr>
            ) : (
              watchUrls.map((url) => (
                <tr key={url.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {url.artist?.name || '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <a
                      href={url.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-900 truncate block max-w-xs"
                    >
                      {url.site_name || url.url}
                    </a>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => toggleActive(url)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        url.is_active ? 'bg-green-500' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          url.is_active ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    {url.consecutive_errors > 0 && (
                      <span className="ml-2 text-xs text-red-600">
                        (エラー: {url.consecutive_errors}回)
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {url.last_checked_at
                      ? new Date(url.last_checked_at).toLocaleString('ja-JP')
                      : '未チェック'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => setDeleteTarget(url)}
                      className="text-red-600 hover:text-red-900"
                    >
                      削除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 削除確認モーダル */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 overflow-hidden">
            <div className="px-6 py-4 bg-red-600">
              <h3 className="text-lg font-medium text-white">
                監視URLを削除
              </h3>
            </div>
            <div className="px-6 py-4">
              <p className="text-gray-700 mb-2">
                以下の監視URLを削除しますか？
              </p>
              <p className="text-sm text-gray-500 bg-gray-50 p-2 rounded break-all">
                {deleteTarget.site_name || deleteTarget.url}
              </p>
              <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm text-yellow-800">
                  このURLに紐づくニュースも削除されます。
                </p>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                キャンセル
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? '削除中...' : '削除する'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
