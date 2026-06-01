import { describe, it, expect } from 'vitest'
import {
  calculateQualityScore,
  isContentTooShort,
  estimateReadingTime,
  calculateTextDensity,
  detectPageType,
  extractDomain,
  countWords,
} from '@/lib/extract'

describe('extract', () => {
  describe('calculateQualityScore', () => {
    it('should give high score for content with article tag and long text', () => {
      const result = calculateQualityScore({
        text: 'a'.repeat(3000),
        title: 'Test Title',
        hasArticle: true,
        hasMain: false,
        textDensity: 0.8,
      })
      expect(result.score).toBeGreaterThanOrEqual(80)
      expect(result.confidence).toBe('high')
    })

    it('should give low score for short text without semantic tags', () => {
      const result = calculateQualityScore({
        text: 'short',
        title: '',
        hasArticle: false,
        hasMain: false,
        textDensity: 0.1,
      })
      expect(result.score).toBeLessThan(50)
      expect(result.confidence).toBe('low')
    })

    it('should give medium score for content with main tag', () => {
      const result = calculateQualityScore({
        text: 'Some reasonable content here with enough words and more text to reach a decent length for scoring.',
        title: 'Title',
        hasArticle: false,
        hasMain: true,
        textDensity: 0.5,
      })
      expect(result.score).toBeGreaterThanOrEqual(40)
      expect(result.score).toBeLessThan(100)
    })

    it('should clamp score to 0-100 range', () => {
      const result = calculateQualityScore({
        text: '',
        title: '',
        hasArticle: false,
        hasMain: false,
        textDensity: 0,
      })
      expect(result.score).toBeGreaterThanOrEqual(0)
      expect(result.score).toBeLessThanOrEqual(100)
    })
  })

  describe('isContentTooShort', () => {
    it('should return true for short text', () => {
      expect(isContentTooShort('hi')).toBe(true)
    })

    it('should return false for adequate text', () => {
      expect(isContentTooShort('This is a reasonable piece of content with enough words to be useful.')).toBe(false)
    })

    it('should handle whitespace-only text', () => {
      expect(isContentTooShort('   ')).toBe(true)
    })
  })

  describe('estimateReadingTime', () => {
    it('should return at least 1 minute', () => {
      expect(estimateReadingTime('short')).toBe(1)
    })

    it('should estimate reading time for Chinese text', () => {
      const text = '中'.repeat(800) // 800 chars, ~2 min at 400 chars/min
      expect(estimateReadingTime(text)).toBe(2)
    })

    it('should estimate reading time for English text', () => {
      const text = 'word '.repeat(500) // 500 words, ~2 min at 230 wpm
      expect(estimateReadingTime(text)).toBeGreaterThanOrEqual(2)
    })
  })

  describe('calculateTextDensity', () => {
    it('should return 0 for empty html', () => {
      expect(calculateTextDensity('', 'text')).toBe(0)
    })

    it('should calculate density correctly', () => {
      const density = calculateTextDensity('abcdefghij', 'abcde')
      expect(density).toBe(0.5)
    })
  })

  describe('detectPageType', () => {
    it('should detect YouTube', () => {
      expect(detectPageType('https://www.youtube.com/watch?v=abc123')).toBe('youtube')
      expect(detectPageType('https://youtu.be/abc123')).toBe('youtube')
      expect(detectPageType('https://www.youtube.com/shorts/abc123')).toBe('youtube')
    })

    it('should detect arXiv', () => {
      expect(detectPageType('https://arxiv.org/abs/2301.00001')).toBe('paper')
    })

    it('should detect GitHub', () => {
      expect(detectPageType('https://github.com/user/repo/blob/main/README.md')).toBe('github')
    })

    it('should detect Medium', () => {
      expect(detectPageType('https://medium.com/@user/article')).toBe('blog')
    })

    it('should default to article', () => {
      expect(detectPageType('https://example.com/article')).toBe('article')
    })
  })

  describe('extractDomain', () => {
    it('should extract domain without www', () => {
      expect(extractDomain('https://www.example.com/path')).toBe('example.com')
    })

    it('should extract domain without www prefix', () => {
      expect(extractDomain('https://example.com/path')).toBe('example.com')
    })

    it('should handle invalid URL', () => {
      expect(extractDomain('not-a-url')).toBe('not-a-url')
    })
  })

  describe('countWords', () => {
    it('should count English words', () => {
      expect(countWords('hello world test')).toBe(3)
    })

    it('should count Chinese characters', () => {
      expect(countWords('你好世界')).toBe(4)
    })

    it('should count mixed content', () => {
      const count = countWords('Hello 你好 World 世界')
      expect(count).toBe(6) // 2 English words + 4 Chinese chars
    })

    it('should handle empty string', () => {
      expect(countWords('')).toBe(0)
    })
  })
})
