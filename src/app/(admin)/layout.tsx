'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { CollectionProvider, useCollection } from '@/contexts/CollectionContext'
import { ToastProvider } from '@/components/Toast'

const navItems = [
  { href: '/', label: 'ダッシュボード' },
  { href: '/artists', label: 'アーティスト' },
  { href: '/watch-urls', label: '監視URL' },
  { href: '/news', label: 'ニュース' },
  { href: '/logs', label: 'ログ' },
  { href: '/settings', label: '設定' },
]

function GlobalCollectionIndicator() {
  const { isCollecting } = useCollection()

  if (!isCollecting) return null

  return (
    <div className="flex items-center gap-2 px-3 py-1 bg-indigo-100 rounded-full">
      <svg
        className="animate-spin h-4 w-4 text-indigo-600"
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
      <span className="text-sm font-medium text-indigo-700">収集中...</span>
    </div>
  )
}

function GlobalModal() {
  const { showModal, result, closeModal } = useCollection()

  if (!showModal || !result) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className={`px-6 py-4 ${result.success ? 'bg-green-600' : 'bg-red-600'}`}>
          <h3 className="text-lg font-medium text-white">
            {result.success ? '収集完了' : 'エラー'}
          </h3>
        </div>
        <div className="px-6 py-4">
          {result.success && result.summary ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded">
                <p className="text-sm text-gray-500">チェックURL数</p>
                <p className="text-2xl font-bold">{result.summary.totalUrlsChecked}</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded">
                <p className="text-sm text-gray-500">発見ニュース</p>
                <p className="text-2xl font-bold">{result.summary.totalNewsFound}</p>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded">
                <p className="text-sm text-gray-500">新着ニュース</p>
                <p className="text-2xl font-bold text-blue-600">{result.summary.newNewsCount}</p>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded">
                <p className="text-sm text-gray-500">ツアーニュース</p>
                <p className="text-2xl font-bold text-purple-600">{result.summary.tourNewsCount}</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded">
                <p className="text-sm text-gray-500">通知送信数</p>
                <p className="text-2xl font-bold text-green-600">{result.summary.notificationsSent}</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded">
                <p className="text-sm text-gray-500">エラー</p>
                <p className="text-2xl font-bold text-red-600">{result.summary.errors}</p>
              </div>
            </div>
          ) : (
            <p className="text-red-700">{result.error}</p>
          )}
        </div>
        <div className="px-6 py-4 bg-gray-50 flex justify-end">
          <button
            onClick={closeModal}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  )
}

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-[#C01920] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <img
                  src="/logo.svg"
                  alt="Fanfan Auto"
                  className="h-8"
                />
              </div>
              <div className="hidden sm:ml-8 sm:flex sm:space-x-4">
                {navItems.map((item) => {
                  const isActive = pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <GlobalCollectionIndicator />
              <button
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center px-3 py-1.5 text-sm text-white/80 hover:text-white hover:bg-white/10 rounded-md"
              >
                ログアウト
              </button>
              {/* ハンバーガーメニューボタン */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="sm:hidden inline-flex items-center justify-center p-2 rounded-md text-white/80 hover:text-white hover:bg-white/10"
              >
                {mobileMenuOpen ? (
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* モバイルメニュー */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-white/20">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3 py-2 rounded-md text-base font-medium ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
              <button
                onClick={handleLogout}
                className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-white/80 hover:bg-white/10 hover:text-white"
              >
                ログアウト
              </button>
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {children}
      </main>

      <GlobalModal />
    </div>
  )
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <CollectionProvider>
      <ToastProvider>
        <AdminLayoutContent>{children}</AdminLayoutContent>
      </ToastProvider>
    </CollectionProvider>
  )
}
