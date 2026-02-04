import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

export type TourAnalysis = {
  isTourRelated: boolean
  isPastEvent: boolean
  confidence: 'high' | 'medium' | 'low'
  category: 'tour' | 'live' | 'festival' | 'fanmeeting' | 'event' | null
  reason: string
  tourDetails: {
    eventName: string | null
    dates: string[]
    venues: string[]
    ticketInfo: string | null
  } | null
}

function buildPrompt(
  title: string,
  content: string | undefined,
  artistName: string,
  publishedAt?: string
): string {
  const today = new Date().toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tokyo',
  })

  return `あなたはアイドル・アーティストのニュース分析の専門家です。
以下のニュースがツアー・ライブ関連かどうかを判定してください。

【今日の日付】
${today}

【アーティスト名】
${artistName}

【ニュースタイトル】
${title}

【記事の公開日】
${publishedAt || '（不明）'}

【ニュース本文】
${content || '（なし）'}

【判定基準】
ツアー関連として判定すべきもの：
- ツアー、ライブ、コンサート（具体的なツアーの開始の告知がなされているものが好ましい）
- フェス出演

ツアー関連ではないもの：
- 公演レポート、ライブレポート、コンサートレポート（過去の公演のレビュー記事）
- グッズ情報、CD発売、配信開始
- TV出演、ラジオ、メディア出演
- 写真集、書籍発売
- 握手会、ライブに付随したイベント

【過去イベントの判定】
イベントの日程が今日の日付より前（過去）の場合は isPastEvent: true としてください。
記事の公開日も参考にしてください。公開日が古い場合、イベントも過去の可能性が高いです。
日程が不明な場合や、未来の日程が含まれる場合は isPastEvent: false としてください。

以下のJSON形式で回答してください：
{
  "isTourRelated": boolean,
  "isPastEvent": boolean,
  "confidence": "high" | "medium" | "low",
  "category": "tour" | "live" | "festival" | "fanmeeting" | "event" | null,
  "reason": "判定理由を簡潔に",
  "tourDetails": {
    "eventName": "イベント名（わかれば）",
    "dates": ["日程（わかれば）"],
    "venues": ["会場（わかれば）"],
    "ticketInfo": "チケット情報（わかれば）"
  }
}`
}

async function callAnthropic(prompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured')
  }

  const anthropic = new Anthropic({ apiKey })

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const textContent = response.content.find((c) => c.type === 'text')
  if (!textContent || textContent.type !== 'text') {
    throw new Error('No text response from Anthropic')
  }

  return textContent.text
}

async function callOpenAI(prompt: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured')
  }

  const openai = new OpenAI({ apiKey })

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = response.choices[0]?.message?.content
  if (!text) {
    throw new Error('No text response from OpenAI')
  }

  return text
}

function parseResponse(text: string): TourAnalysis {
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Failed to parse AI response as JSON')
  }
  return JSON.parse(jsonMatch[0]) as TourAnalysis
}

// ニュースがツアー関連かどうかをAIで判定
export async function analyzeNews(
  title: string,
  content: string | undefined,
  artistName: string,
  publishedAt?: string
): Promise<TourAnalysis> {
  const provider = process.env.AI_PROVIDER || 'anthropic'
  const prompt = buildPrompt(title, content, artistName, publishedAt)

  const text =
    provider === 'openai'
      ? await callOpenAI(prompt)
      : await callAnthropic(prompt)

  return parseResponse(text)
}
