import type { ExtractedContent, SummaryError } from '@/types'
import { extractPageContent, calculateQualityScore, calculateTextDensity, countWords, extractDomain, detectPageType, estimateReadingTime } from '@/lib/extract'
import { detectYouTubePage, fetchYouTubeSubtitles } from './youtube-detector'
import { isYouTubeUrl } from '@/lib/youtube'

/**
 * Content Script 主入口。
 * Plasmo 自动注入此脚本到匹配的页面中。
 * 监听来自 Background 的 EXTRACT_CONTENT 消息。
 */

chrome.runtime.onMessage.addListener(
  (
    message: { type: string },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    if (message.type === 'EXTRACT_CONTENT') {
      handleExtractContent()
        .then((result) => sendResponse(result))
        .catch((err) => {
          const error: SummaryError = {
            type: 'extraction_failed',
            message: err instanceof Error ? err.message : '内容提取失败',
            quality: 0,
          }
          sendResponse({ type: 'EXTRACT_CONTENT_ERROR', error })
        })
      return true // 异步响应
    }
  }
)

async function handleExtractContent(): Promise<
  | { type: 'EXTRACT_CONTENT_RESULT'; data: ExtractedContent }
  | { type: 'EXTRACT_CONTENT_ERROR'; error: SummaryError }
> {
  const url = location.href

  // YouTube 特殊处理
  if (isYouTubeUrl(url)) {
    return handleYouTubeExtraction()
  }

  // 通用页面提取
  return handleGenericExtraction()
}

async function handleGenericExtraction(): Promise<
  | { type: 'EXTRACT_CONTENT_RESULT'; data: ExtractedContent }
  | { type: 'EXTRACT_CONTENT_ERROR'; error: SummaryError }
> {
  const raw = extractPageContent()
  const url = raw.url
  const domain = extractDomain(url)
  const pageType = detectPageType(url)

  // 计算文本密度
  const textDensity = calculateTextDensity(raw.html, raw.text)

  // 质量评分
  const quality = calculateQualityScore({
    text: raw.text,
    title: raw.title,
    hasArticle: raw.hasArticle,
    hasMain: raw.hasMain,
    textDensity,
  })

  const wordCount = countWords(raw.text)
  const readingTime = estimateReadingTime(raw.text)

  const data: ExtractedContent = {
    title: raw.title,
    text: raw.text,
    url,
    domain,
    wordCount,
    charCount: raw.text.length,
    type: pageType,
    quality,
    metadata: {
      ...raw.metadata,
      readingTime,
    },
    extractedAt: Date.now(),
  }

  return { type: 'EXTRACT_CONTENT_RESULT', data }
}

async function handleYouTubeExtraction(): Promise<
  | { type: 'EXTRACT_CONTENT_RESULT'; data: ExtractedContent }
  | { type: 'EXTRACT_CONTENT_ERROR'; error: SummaryError }
> {
  const detection = detectYouTubePage()
  const url = location.href
  const domain = extractDomain(url)

  // 尝试获取字幕
  const { subtitles, error } = await fetchYouTubeSubtitles()

  if (error && subtitles.length === 0) {
    // 没有字幕，回退到页面文本提取
    const raw = extractPageContent()
    const wordCount = countWords(raw.text)

    const data: ExtractedContent = {
      title: raw.title || detection.metadata?.title || 'YouTube 视频',
      text: raw.text,
      url,
      domain,
      wordCount,
      charCount: raw.text.length,
      type: 'youtube',
      quality: { score: 30, reason: '无字幕，使用页面文本', confidence: 'low' },
      metadata: {
        ...detection.metadata,
        duration: detection.metadata?.duration
          ? formatDuration(detection.metadata.duration)
          : undefined,
      },
      extractedAt: Date.now(),
    }

    return { type: 'EXTRACT_CONTENT_RESULT', data }
  }

  // 有字幕，使用字幕文本
  const subtitleText = subtitles.map((s) => s.text).join(' ')
  const wordCount = countWords(subtitleText)

  const data: ExtractedContent = {
    title: detection.metadata?.title || document.title.replace(/ - YouTube$/, '') || 'YouTube 视频',
    text: subtitleText,
    url,
    domain,
    wordCount,
    charCount: subtitleText.length,
    type: 'youtube',
    quality: { score: 85, reason: '基于视频字幕', confidence: 'high' },
    metadata: {
      channelName: detection.metadata?.channelName,
      duration: detection.metadata?.duration,
      subtitles,
      readingTime: Math.ceil(subtitles.reduce((sum, s) => sum + (s.endTime - s.startTime), 0) / 60),
    },
    extractedAt: Date.now(),
  }

  return { type: 'EXTRACT_CONTENT_RESULT', data }
}

function formatDuration(iso: string): string {
  if (!iso) return ''
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return iso
  const h = parseInt(match[1] ?? '0', 10)
  const m = parseInt(match[2] ?? '0', 10)
  const s = parseInt(match[3] ?? '0', 10)
  const parts: string[] = []
  if (h > 0) parts.push(`${h}小时`)
  if (m > 0) parts.push(`${m}分钟`)
  if (s > 0 || parts.length === 0) parts.push(`${s}秒`)
  return parts.join('')
}
