import type { SubtitleCue } from '@/types'
import { isYouTubeUrl, extractVideoId, parseYouTubeSubtitles, getAvailableSubtitleTracks, extractYouTubeMetadata, formatDuration } from '@/lib/youtube'

export { isYouTubeUrl, extractVideoId }

/**
 * 检测当前是否为 YouTube 页面并提取视频元数据
 */
export function detectYouTubePage(): {
  isYouTube: boolean
  videoId: string | null
  metadata: {
    title: string
    channelName: string
    duration: string
  } | null
} {
  const url = location.href

  if (!isYouTubeUrl(url)) {
    return { isYouTube: false, videoId: null, metadata: null }
  }

  const videoId = extractVideoId(url)
  const metadata = extractYouTubeMetadata()

  return { isYouTube: true, videoId, metadata }
}

/**
 * 尝试获取 YouTube 字幕
 */
export async function fetchYouTubeSubtitles(lang = 'zh'): Promise<{
  subtitles: SubtitleCue[]
  error?: string
}> {
  const tracks = getAvailableSubtitleTracks()

  if (tracks.length === 0) {
    return { subtitles: [], error: '该视频没有可用字幕' }
  }

  // 优先选择指定语言，回退到英文，再回退到第一个
  let track = tracks.find((t) => t.lang === lang)
  if (!track) track = tracks.find((t) => t.lang === 'en')
  if (!track) track = tracks[0]

  try {
    const response = await fetch(track.url)
    const xml = await response.text()
    const subtitles = parseYouTubeSubtitles(xml)
    return { subtitles }
  } catch {
    return { subtitles: [], error: '字幕获取失败' }
  }
}
