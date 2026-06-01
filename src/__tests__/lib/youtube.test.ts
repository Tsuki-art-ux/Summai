import { describe, it, expect } from 'vitest'
import {
  isYouTubeUrl,
  extractVideoId,
  parseYouTubeSubtitles,
  formatDuration,
} from '@/lib/youtube'

describe('youtube', () => {
  describe('isYouTubeUrl', () => {
    it('should detect youtube.com/watch URLs', () => {
      expect(isYouTubeUrl('https://www.youtube.com/watch?v=abc123')).toBe(true)
    })

    it('should detect youtu.be short URLs', () => {
      expect(isYouTubeUrl('https://youtu.be/abc123')).toBe(true)
    })

    it('should detect YouTube Shorts', () => {
      expect(isYouTubeUrl('https://www.youtube.com/shorts/abc123')).toBe(true)
    })

    it('should reject non-YouTube URLs', () => {
      expect(isYouTubeUrl('https://example.com')).toBe(false)
      expect(isYouTubeUrl('https://vimeo.com/123')).toBe(false)
    })
  })

  describe('extractVideoId', () => {
    it('should extract ID from watch URL', () => {
      expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    })

    it('should extract ID from short URL', () => {
      expect(extractVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    })

    it('should extract ID from Shorts URL', () => {
      expect(extractVideoId('https://www.youtube.com/shorts/abc123')).toBe('abc123')
    })

    it('should return null for non-YouTube URLs', () => {
      expect(extractVideoId('https://example.com')).toBeNull()
    })

    it('should return null for YouTube pages without video ID', () => {
      expect(extractVideoId('https://www.youtube.com/')).toBeNull()
    })
  })

  describe('parseYouTubeSubtitles', () => {
    it('should parse XML subtitles', () => {
      const xml = `<?xml version="1.0" encoding="utf-8" ?>
<transcript>
  <text start="0" dur="5">Hello everyone</text>
  <text start="5" dur="5">Welcome to the video</text>
  <text start="10" dur="3">Let&apos;s begin</text>
</transcript>`

      const cues = parseYouTubeSubtitles(xml)
      expect(cues).toHaveLength(3)
      expect(cues[0]).toEqual({
        startTime: 0,
        endTime: 5,
        text: 'Hello everyone',
      })
      expect(cues[1]).toEqual({
        startTime: 5,
        endTime: 10,
        text: 'Welcome to the video',
      })
      expect(cues[2].text).toBe("Let's begin")
    })

    it('should skip empty text cues', () => {
      const xml = `<?xml version="1.0"?>
<transcript>
  <text start="0" dur="5">Hello</text>
  <text start="5" dur="5">  </text>
  <text start="10" dur="5">World</text>
</transcript>`

      const cues = parseYouTubeSubtitles(xml)
      expect(cues).toHaveLength(2)
      expect(cues[0].text).toBe('Hello')
      expect(cues[1].text).toBe('World')
    })

    it('should handle empty transcript', () => {
      const xml = `<?xml version="1.0"?><transcript></transcript>`
      const cues = parseYouTubeSubtitles(xml)
      expect(cues).toHaveLength(0)
    })
  })

  describe('formatDuration', () => {
    it('should format hours and minutes', () => {
      expect(formatDuration('PT1H30M')).toBe('1小时30分钟')
    })

    it('should format minutes and seconds', () => {
      expect(formatDuration('PT10M30S')).toBe('10分钟30秒')
    })

    it('should format seconds only', () => {
      expect(formatDuration('PT45S')).toBe('45秒')
    })

    it('should handle empty string', () => {
      expect(formatDuration('')).toBe('')
    })

    it('should handle invalid format', () => {
      expect(formatDuration('invalid')).toBe('invalid')
    })

    it('should handle zero duration', () => {
      expect(formatDuration('PT0S')).toBe('0秒')
    })
  })
})
