'use client'

import { useCollection } from '@/contexts/CollectionContext'

export default function Dashboard() {
  const { isCollecting, startCollection } = useCollection()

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
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">
                登録アーティスト
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">-</dd>
            </dl>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">
                監視URL
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">-</dd>
            </dl>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">
                保存ニュース
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">-</dd>
            </dl>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">
                ツアー情報
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">-</dd>
            </dl>
          </div>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">
          最近のアクティビティ
        </h2>
        <p className="text-gray-500 text-sm">
          まだアクティビティがありません。監視URLを登録して収集を開始してください。
        </p>
      </div>
    </div>
  )
}
