'use client'

import { useState, useEffect } from 'react'

type Artist = {
  id: string
  name: string
  name_kana?: string
  image_url?: string
  is_cron_enabled: boolean
  created_at: string
}

type WatchUrl = {
  id: string
  url: string
  site_name?: string
  is_active: boolean
  last_checked_at?: string
}

export default function ArtistsPage() {
  const [artists, setArtists] = useState<Artist[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [newArtist, setNewArtist] = useState({ name: '', name_kana: '' })
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null)
  const [watchUrls, setWatchUrls] = useState<WatchUrl[]>([])
  const [isLoadingUrls, setIsLoadingUrls] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Artist | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchArtists = async () => {
    try {
      const response = await fetch('/api/admin/artists')
      const data = await response.json()
      setArtists(data.data || [])
    } catch (error) {
      console.error('Failed to fetch artists:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchWatchUrls = async (artistId: string) => {
    setIsLoadingUrls(true)
    try {
      const response = await fetch(`/api/admin/watch-urls?artist_id=${artistId}`)
      const data = await response.json()
      setWatchUrls(data.data || [])
    } catch (error) {
      console.error('Failed to fetch watch URLs:', error)
      setWatchUrls([])
    } finally {
      setIsLoadingUrls(false)
    }
  }

  useEffect(() => {
    fetchArtists()
  }, [])

  const handleArtistClick = (artistId: string) => {
    if (selectedArtistId === artistId) {
      setSelectedArtistId(null)
      setWatchUrls([])
    } else {
      setSelectedArtistId(artistId)
      fetchWatchUrls(artistId)
    }
  }

  const toggleCronEnabled = async (artist: Artist, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const response = await fetch('/api/admin/artists', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: artist.id,
          is_cron_enabled: !artist.is_cron_enabled,
        }),
      })

      if (response.ok) {
        setArtists(
          artists.map((a) =>
            a.id === artist.id ? { ...a, is_cron_enabled: !a.is_cron_enabled } : a
          )
        )
      }
    } catch (error) {
      console.error('Failed to toggle cron:', error)
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsAdding(true)

    try {
      const response = await fetch('/api/admin/artists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newArtist),
      })

      if (response.ok) {
        setNewArtist({ name: '', name_kana: '' })
        fetchArtists()
      }
    } catch (error) {
      console.error('Failed to add artist:', error)
    } finally {
      setIsAdding(false)
    }
  }

  const handleDeleteClick = (artist: Artist, e: React.MouseEvent) => {
    e.stopPropagation()
    setDeleteTarget(artist)
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return

    setIsDeleting(true)
    try {
      const response = await fetch('/api/admin/artists', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      })

      if (response.ok) {
        setDeleteTarget(null)
        if (selectedArtistId === deleteTarget.id) {
          setSelectedArtistId(null)
          setWatchUrls([])
        }
        fetchArtists()
      }
    } catch (error) {
      console.error('Failed to delete artist:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">アーティスト管理</h1>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          新規アーティスト登録
        </h2>
        <form onSubmit={handleAdd} className="flex gap-4">
          <input
            type="text"
            placeholder="アーティスト名"
            value={newArtist.name}
            onChange={(e) =>
              setNewArtist({ ...newArtist, name: e.target.value })
            }
            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            required
          />
          <input
            type="text"
            placeholder="カナ（任意）"
            value={newArtist.name_kana}
            onChange={(e) =>
              setNewArtist({ ...newArtist, name_kana: e.target.value })
            }
            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={isAdding}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
          >
            {isAdding ? '追加中...' : '追加'}
          </button>
        </form>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                アーティスト名
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                カナ
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Cron対象
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                登録日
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
            ) : artists.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                  アーティストが登録されていません
                </td>
              </tr>
            ) : (
              artists.map((artist) => (
                <>
                  <tr
                    key={artist.id}
                    onClick={() => handleArtistClick(artist.id)}
                    className={`cursor-pointer hover:bg-gray-50 ${
                      selectedArtistId === artist.id ? 'bg-indigo-50' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      <div className="flex items-center">
                        <span
                          className={`mr-2 transition-transform ${
                            selectedArtistId === artist.id ? 'rotate-90' : ''
                          }`}
                        >
                          ▶
                        </span>
                        {artist.name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {artist.name_kana || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={(e) => toggleCronEnabled(artist, e)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          artist.is_cron_enabled
                            ? 'bg-indigo-600'
                            : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            artist.is_cron_enabled
                              ? 'translate-x-6'
                              : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(artist.created_at).toLocaleDateString('ja-JP')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={(e) => handleDeleteClick(artist, e)}
                        className="text-red-600 hover:text-red-900"
                      >
                        削除
                      </button>
                    </td>
                  </tr>
                  {selectedArtistId === artist.id && (
                    <tr key={`${artist.id}-urls`}>
                      <td colSpan={5} className="px-6 py-4 bg-gray-50">
                        <div className="ml-6">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">
                            監視URL一覧
                          </h4>
                          {isLoadingUrls ? (
                            <p className="text-sm text-gray-500">読み込み中...</p>
                          ) : watchUrls.length === 0 ? (
                            <p className="text-sm text-gray-500">
                              監視URLが登録されていません
                            </p>
                          ) : (
                            <ul className="space-y-2">
                              {watchUrls.map((url) => (
                                <li
                                  key={url.id}
                                  className="flex items-center text-sm"
                                >
                                  <span
                                    className={`inline-block w-2 h-2 rounded-full mr-2 ${
                                      url.is_active
                                        ? 'bg-green-500'
                                        : 'bg-red-500'
                                    }`}
                                  />
                                  <a
                                    href={url.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-indigo-600 hover:text-indigo-900"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {url.site_name || url.url}
                                  </a>
                                  {url.last_checked_at && (
                                    <span className="ml-2 text-gray-400 text-xs">
                                      (最終チェック:{' '}
                                      {new Date(url.last_checked_at).toLocaleString(
                                        'ja-JP'
                                      )}
                                      )
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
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
                アーティストを削除
              </h3>
            </div>
            <div className="px-6 py-4">
              <p className="text-gray-700 mb-4">
                <span className="font-bold">{deleteTarget.name}</span> を削除しますか？
              </p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm text-yellow-800 font-medium mb-1">
                  以下のデータも同時に削除されます：
                </p>
                <ul className="text-sm text-yellow-700 list-disc list-inside">
                  <li>このアーティストに紐づく監視URL</li>
                  <li>このアーティストに紐づくニュース</li>
                </ul>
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
