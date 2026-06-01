import type { SubtitleCue } from '@/types'

/**
 * 检测 URL 是否为 YouTube 视频页面
 */
export function isYouTubeUrl(url: string): boolean {
  return /youtube\.com\/watch|youtu\.be\/|youtube\.com\/shorts\//.test(url)
}

/**
 * 从 URL 提取 YouTube 视频 ID
 */
export function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url)

    // youtube.com/watch?v=xxx
    const v = parsed.searchParams.get('v')
    if (v) return v

    // youtu.be/xxx
    if (parsed.hostname === 'youtu.be') {
      return parsed.pathname.slice(1) || null
    }

    // youtube.com/shorts/xxx
    const shortsMatch = parsed.pathname.match(/\/shorts\/([a-zA-Z0-9_-]+)/)
    if (shortsMatch) return shortsMatch[1]

    return null
  } catch {
    return null
  }
}

/**
 * 解析 YouTube XML 字幕为结构化数据
 */
export function parseYouTubeSubtitles(xml: string): SubtitleCue[] {
  const cues: SubtitleCue[] = []

  // 使用 DOMParser 解析
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'text/xml')

  const textElements = doc.querySelectorAll('text')

  textElements.forEach((el) => {
    const start = parseFloat(el.getAttribute('start') ?? '0')
    const duration = parseFloat(el.getAttribute('dur') ?? '0')
    const text = decodeHTMLEntities(el.textContent ?? '').trim()

    if (text.length > 0) {
      cues.push({
        startTime: start,
        endTime: start + duration,
        text,
      })
    }
  })

  return cues
}

/**
 * 将字幕分段合并为完整文本
 */
export function subtitlesToText(cues: SubtitleCue[]): string {
  return cues.map((cue) => cue.text).join(' ')
}

/**
 * 从 YouTube 页面提取视频元数据
 * 在 content script 环境中运行
 */
export function extractYouTubeMetadata(): {
  title: string
  channelName: string
  duration: string
} {
  const title =
    document.querySelector('h1.yt-watch-metadata-title, h1.ytd-watch-metadata h1')?.textContent?.trim() ??
    document.querySelector('meta[name="title"]')?.getAttribute('content') ??
    document.title.replace(/ - YouTube$/, '') ??
    ''

  const channelName =
    document.querySelector('ytd-channel-name a, .yt-channel-name a')?.textContent?.trim() ??
    document.querySelector('link[itemprop="name"]')?.getAttribute('content') ??
    ''

  const duration =
    document.querySelector('meta[itemprop="duration"]')?.getAttribute('content') ??
    ''

  return { title, channelName, duration }
}

/**
 * 尝试从 YouTube 页面获取字幕列表
 */
export function getAvailableSubtitleTracks(): Array<{ lang: string; url: string }> {
  const tracks: Array<{ lang: string; url: string }> = []

  // 尝试从 ytInitialPlayerResponse 获取
  try {
    const scripts = document.querySelectorAll('script')
    for (const script of scripts) {
      const content = script.textContent ?? ''
      if (content.includes('captionTracks')) {
        const match = content.match(/"captionTracks":\s*(\[.*?\])/)
        if (match?.[1]) {
          const parsed = JSON.parse(match[1])
          for (const track of parsed) {
            if (track.languageCode && track.baseUrl) {
              tracks.push({
                lang: track.languageCode,
                url: track.baseUrl,
              })
            }
          }
        }
        break
      }
    }
  } catch {
    // 页面脚本中 ytInitialPlayerResponse 不存在
  }

  return tracks
}

/**
 * 格式化 ISO 8601 时长为可读格式
 */
export function formatDuration(isoDuration: string): string {
  if (!isoDuration) return ''

  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return isoDuration

  const hours = parseInt(match[1] ?? '0', 10)
  const minutes = parseInt(match[2] ?? '0', 10)
  const seconds = parseInt(match[3] ?? '0', 10)

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}小时`)
  if (minutes > 0) parts.push(`${minutes}分钟`)
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}秒`)

  return parts.join('')
}

// ---------- 内部辅助 ----------

function decodeHTMLEntities(text: string): string {
  const textarea = document.createElement('textarea')
  textarea.innerHTML = text
  return textarea.value
}
