'use client'

import { useState, useEffect } from 'react'
import { useToast } from '@/components/Toast'

type DiscordWebhook = {
  id: string
  label: string
  url: string
  webhook_type: 'notification' | 'admin'
  is_active: boolean
  created_at: string
}

const WEBHOOK_TYPE_LABELS: Record<string, string> = {
  notification: 'ツアー通知',
  admin: '管理者通知',
}

export default function SettingsPage() {
  const [webhooks, setWebhooks] = useState<DiscordWebhook[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DiscordWebhook | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [newWebhook, setNewWebhook] = useState({
    label: '',
    url: '',
    webhook_type: 'notification' as 'notification' | 'admin',
  })
  const { showToast } = useToast()

  const fetchWebhooks = async () => {
    try {
      const response = await fetch('/api/admin/webhooks')
      const data = await response.json()
      setWebhooks(data.data || [])
    } catch (error) {
      console.error('Failed to fetch webhooks:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchWebhooks()
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsAdding(true)

    try {
      const response = await fetch('/api/admin/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWebhook),
      })
      const data = await response.json()

      if (response.ok) {
        setNewWebhook({ label: '', url: '', webhook_type: 'notification' })
        fetchWebhooks()
        showToast('Webhookを追加しました')
      } else {
        showToast(data.error || 'Webhookの追加に失敗しました', 'error')
      }
    } catch {
      showToast('Webhookの追加に失敗しました', 'error')
    } finally {
      setIsAdding(false)
    }
  }

  const toggleActive = async (webhook: DiscordWebhook) => {
    try {
      const response = await fetch('/api/admin/webhooks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: webhook.id, is_active: !webhook.is_active }),
      })

      if (response.ok) {
        setWebhooks(webhooks.map((w) =>
          w.id === webhook.id ? { ...w, is_active: !w.is_active } : w
        ))
        showToast(`Webhookを${!webhook.is_active ? '有効' : '無効'}にしました`)
      } else {
        showToast('更新に失敗しました', 'error')
      }
    } catch {
      showToast('更新に失敗しました', 'error')
    }
  }

  const handleTest = async (webhook: DiscordWebhook) => {
    setTestingId(webhook.id)
    try {
      const response = await fetch('/api/admin/webhooks/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: webhook.url }),
      })
      const data = await response.json()

      if (response.ok) {
        showToast('テスト送信しました')
      } else {
        showToast(data.error || 'テスト送信に失敗しました', 'error')
      }
    } catch {
      showToast('テスト送信に失敗しました', 'error')
    } finally {
      setTestingId(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)

    try {
      const response = await fetch('/api/admin/webhooks', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      })

      if (response.ok) {
        setDeleteTarget(null)
        fetchWebhooks()
        showToast('Webhookを削除しました')
      } else {
        showToast('削除に失敗しました', 'error')
      }
    } catch {
      showToast('削除に失敗しました', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  const maskUrl = (url: string) => {
    const match = url.match(/^(https:\/\/discord\.com\/api\/webhooks\/\d+\/)(.+)$/)
    if (match) {
      return `${match[1]}${'*'.repeat(8)}`
    }
    return url
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">設定</h1>

      {/* Discord Webhook設定 */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-indigo-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
            </svg>
            <h2 className="text-lg font-medium text-gray-900">Discord Webhook</h2>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            ツアー通知・管理者通知の送信先Webhookを管理します。複数登録可能です。
          </p>
        </div>

        {/* 追加フォーム */}
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="text-sm font-medium text-gray-700 mb-3">新規追加</h3>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="ラベル（例：ツアー通知ch）"
                value={newWebhook.label}
                onChange={(e) => setNewWebhook({ ...newWebhook, label: e.target.value })}
                className="rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                required
              />
              <select
                value={newWebhook.webhook_type}
                onChange={(e) =>
                  setNewWebhook({ ...newWebhook, webhook_type: e.target.value as 'notification' | 'admin' })
                }
                className="rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              >
                <option value="notification">ツアー通知</option>
                <option value="admin">管理者通知</option>
              </select>
              <button
                type="submit"
                disabled={isAdding}
                className="inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
              >
                {isAdding ? '追加中...' : '追加'}
              </button>
            </div>
            <input
              type="url"
              placeholder="https://discord.com/api/webhooks/..."
              value={newWebhook.url}
              onChange={(e) => setNewWebhook({ ...newWebhook, url: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-indigo-500 font-mono"
              required
            />
          </form>
        </div>

        {/* Webhook一覧 */}
        <div className="divide-y divide-gray-100">
          {isLoading ? (
            <div className="px-6 py-8 text-center text-gray-500 text-sm">読み込み中...</div>
          ) : webhooks.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-400 text-sm">
              Webhookが登録されていません
            </div>
          ) : (
            webhooks.map((webhook) => (
              <div key={webhook.id} className="px-6 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">{webhook.label}</span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        webhook.webhook_type === 'notification'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {WEBHOOK_TYPE_LABELS[webhook.webhook_type]}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 font-mono truncate">{maskUrl(webhook.url)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleTest(webhook)}
                    disabled={testingId === webhook.id}
                    className="text-xs px-3 py-1.5 rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {testingId === webhook.id ? '送信中...' : 'テスト'}
                  </button>
                  <button
                    onClick={() => toggleActive(webhook)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      webhook.is_active ? 'bg-indigo-600' : 'bg-gray-200'
                    }`}
                    title={webhook.is_active ? '有効' : '無効'}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        webhook.is_active ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(webhook)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    削除
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 削除確認モーダル */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 overflow-hidden">
            <div className="px-6 py-4 bg-red-600">
              <h3 className="text-lg font-medium text-white">Webhookを削除</h3>
            </div>
            <div className="px-6 py-4">
              <p className="text-gray-700">
                <span className="font-bold">{deleteTarget.label}</span> を削除しますか？
              </p>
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
