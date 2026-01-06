const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY

export type FirecrawlExtractResult = {
  title: string
  content?: string
  url?: string
  publishedAt?: string
}

type FirecrawlResponse = {
  success: boolean
  data?: {
    extract?: {
      news?: FirecrawlExtractResult[]
    }
  }
  error?: string
}

// Firecrawl APIでニュースを抽出
export async function scrapeNews(url: string): Promise<FirecrawlExtractResult[]> {
  if (!FIRECRAWL_API_KEY) {
    throw new Error('FIRECRAWL_API_KEY is not configured')
  }

  const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${FIRECRAWL_API_KEY}`,
    },
    body: JSON.stringify({
      url,
      formats: ['extract'],
      extract: {
        schema: {
          type: 'object',
          properties: {
            news: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string', description: 'ニュースのタイトル' },
                  content: { type: 'string', description: 'ニュースの本文（あれば）' },
                  url: { type: 'string', description: '詳細ページのURL' },
                  publishedAt: { type: 'string', description: '公開日時' },
                },
                required: ['title'],
              },
            },
          },
          required: ['news'],
        },
      },
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Firecrawl API error: ${error}`)
  }

  const result = await response.json() as FirecrawlResponse

  if (!result.success) {
    throw new Error(result.error || 'Unknown Firecrawl error')
  }

  return result.data?.extract?.news || []
}
