import { withRetry } from './retry'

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

  return withRetry(
    async () => {
      console.log(`[FireCrawl] Scraping URL: ${url}`)

      const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${FIRECRAWL_API_KEY}`,
        },
        body: JSON.stringify({
          url,
          formats: ['extract'],
          timeout: 60000,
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

      console.log(`[FireCrawl] Response status: ${response.status}`)
      console.log(`[FireCrawl] Response headers:`, Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const error = await response.text()
        console.error(`[FireCrawl] Error response: ${error}`)
        throw new Error(`Firecrawl API error (${response.status}): ${error}`)
      }

      const result = await response.json() as FirecrawlResponse
      console.log(`[FireCrawl] Success: ${result.success}`)
      console.log(`[FireCrawl] Full response:`, JSON.stringify(result, null, 2))

      if (!result.success) {
        console.error(`[FireCrawl] Failed response:`, result)
        throw new Error(result.error || 'Unknown Firecrawl error')
      }

      const newsItems = result.data?.extract?.news || []
      console.log(`[FireCrawl] Extracted ${newsItems.length} news items`)

      return newsItems
    },
    {
      maxRetries: 2,
      onRetry: (error, attempt) => {
        console.warn(`Firecrawl retry ${attempt} for ${url}:`, error.message)
      },
    }
  )
}
