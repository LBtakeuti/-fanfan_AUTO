import Anthropic from '@anthropic-ai/sdk'

export type TourAnalysis = {
  isTourRelated: boolean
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

// ニュースがツアー関連かどうかをAIで判定
export async function analyzeNews(
  title: string,
  content: string | undefined,
  artistName: string
): Promise<TourAnalysis> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured')
  }

  const anthropic = new Anthropic({ apiKey })

  const prompt = `あなたはアイドル・アーティストのニュース分析の専門家です。
以下のニュースがツアー・ライブ関連かどうかを判定してください。

【アーティスト名】
${artistName}

【ニュースタイトル】
${title}

【ニュース本文】
${content || '（なし）'}

【判定基準】
ツアー関連として判定すべきもの：
- ツアー、ライブ、コンサート（具体的なツアーの開始の告知がなされているものが好ましい）
- フェス出演

ツアー関連ではないもの：
- グッズ情報、CD発売、配信開始
- TV出演、ラジオ、メディア出演
- 写真集、書籍発売
- 握手会、ライブに付随したイベント

以下のJSON形式で回答してください：
{
  "isTourRelated": boolean,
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

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  })

  const textContent = response.content.find((c) => c.type === 'text')
  if (!textContent || textContent.type !== 'text') {
    throw new Error('No text response from Claude')
  }

  // JSONを抽出してパース
  const jsonMatch = textContent.text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Failed to parse Claude response as JSON')
  }

  return JSON.parse(jsonMatch[0]) as TourAnalysis
}
