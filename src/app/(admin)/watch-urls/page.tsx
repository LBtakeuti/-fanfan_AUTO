'use client'

import { useState, useEffect } from 'react'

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
  const [newUrl, setNewUrl] = useState({
    artist_id: '',
    url: '',
    site_name: '',
  })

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
      }
    } catch (error) {
      console.error('Failed to add watch URL:', error)
    } finally {
      setIsAdding(false)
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
              className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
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
              className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              required
            />
            <input
              type="text"
              placeholder="サイト名（任意）"
              value={newUrl.site_name}
              onChange={(e) =>
                setNewUrl({ ...newUrl, site_name: e.target.value })
              }
              className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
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
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                  読み込み中...
                </td>
              </tr>
            ) : watchUrls.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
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
                      {url.url}
                    </a>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {url.is_active ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        有効
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        無効
                      </span>
                    )}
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
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
