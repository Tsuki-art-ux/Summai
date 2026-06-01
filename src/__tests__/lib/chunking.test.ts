import { describe, it, expect } from 'vitest'
import {
  estimateTokens,
  needsChunking,
  splitIntoChunks,
  mergeChunkSummaries,
} from '@/lib/chunking'

describe('chunking', () => {
  describe('estimateTokens', () => {
    it('should estimate English text tokens', () => {
      const text = 'Hello world this is a test'
      const tokens = estimateTokens(text)
      expect(tokens).toBeGreaterThan(0)
      // English ~4 chars/token, 28 chars => ~7 tokens
      expect(tokens).toBeLessThan(20)
    })

    it('should estimate Chinese text tokens', () => {
      const text = '你好世界这是一个测试'
      const tokens = estimateTokens(text)
      expect(tokens).toBeGreaterThan(0)
      // Chinese ~2 chars/token, 10 chars => ~5 tokens
      expect(tokens).toBeLessThan(15)
    })

    it('should handle mixed content', () => {
      const text = 'Hello 你好 World 世界'
      const tokens = estimateTokens(text)
      expect(tokens).toBeGreaterThan(0)
    })

    it('should handle empty string', () => {
      expect(estimateTokens('')).toBe(0)
    })
  })

  describe('needsChunking', () => {
    it('should return false for short text', () => {
      const shortText = 'This is a short text.'
      expect(needsChunking(shortText, 'gpt-4o-mini')).toBe(false)
    })

    it('should return true for very long text', () => {
      const longText = 'a'.repeat(500_000)
      expect(needsChunking(longText, 'gpt-4o-mini')).toBe(true)
    })

    it('should handle unknown model gracefully', () => {
      expect(needsChunking('short text', 'unknown-model')).toBe(true)
    })
  })

  describe('splitIntoChunks', () => {
    it('should return single chunk for short text', () => {
      const text = 'This is a paragraph.\n\nThis is another paragraph.'
      const chunks = splitIntoChunks(text, 'gpt-4o-mini')
      expect(chunks.length).toBe(1)
      expect(chunks[0]).toBe(text)
    })

    it('should split long text into multiple chunks', () => {
      const paragraphs = Array.from({ length: 500 }, (_, i) =>
        `Paragraph ${i}: ${'Lorem ipsum '.repeat(50)}`
      )
      const text = paragraphs.join('\n\n')
      const chunks = splitIntoChunks(text, 'gpt-4o-mini')
      expect(chunks.length).toBeGreaterThan(1)
    })

    it('should handle unknown model', () => {
      const text = 'Some text'
      const chunks = splitIntoChunks(text, 'unknown')
      expect(chunks).toEqual([text])
    })

    it('should preserve paragraph boundaries', () => {
      const paragraphs = ['First paragraph.', 'Second paragraph.', 'Third paragraph.']
      const text = paragraphs.join('\n\n')
      const chunks = splitIntoChunks(text, 'gpt-4o-mini')
      // Short text should be single chunk
      expect(chunks.length).toBe(1)
    })
  })

  describe('mergeChunkSummaries', () => {
    it('should return empty string for empty array', () => {
      expect(mergeChunkSummaries([])).toBe('')
    })

    it('should return single summary unchanged', () => {
      const summary = 'This is a summary.'
      expect(mergeChunkSummaries([summary])).toBe(summary)
    })

    it('should merge multiple summaries with headers', () => {
      const summaries = ['Summary 1', 'Summary 2', 'Summary 3']
      const merged = mergeChunkSummaries(summaries)
      expect(merged).toContain('### 部分 1')
      expect(merged).toContain('### 部分 2')
      expect(merged).toContain('### 部分 3')
      expect(merged).toContain('Summary 1')
      expect(merged).toContain('---')
    })
  })
})
