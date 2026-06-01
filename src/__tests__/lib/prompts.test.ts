import { describe, it, expect } from 'vitest'
import {
  getArticlePrompt,
  getYouTubePrompt,
  getPaperPrompt,
  getPromptForContent,
  renderTemplate,
} from '@/lib/prompts'
import type { ExtractedContent } from '@/types'

function createMockContent(overrides: Partial<ExtractedContent> = {}): ExtractedContent {
  return {
    title: 'Test Article',
    text: 'This is a test article with some content.',
    url: 'https://example.com/article',
    domain: 'example.com',
    wordCount: 8,
    charCount: 37,
    type: 'article',
    quality: { score: 85, reason: 'test', confidence: 'high' },
    extractedAt: Date.now(),
    ...overrides,
  }
}

describe('prompts', () => {
  describe('getArticlePrompt', () => {
    it('should generate bullet mode prompt', () => {
      const content = createMockContent()
      const prompt = getArticlePrompt(content, 'bullet', 'auto')
      expect(prompt).toContain('结构化摘要')
      expect(prompt).toContain(content.title)
      expect(prompt).toContain(content.domain)
    })

    it('should generate brief mode prompt', () => {
      const content = createMockContent()
      const prompt = getArticlePrompt(content, 'brief', 'auto')
      expect(prompt).toContain('一段话')
      expect(prompt).toContain('100 字')
    })

    it('should generate detailed mode prompt', () => {
      const content = createMockContent()
      const prompt = getArticlePrompt(content, 'detailed', 'auto')
      expect(prompt).toContain('详细摘要')
      expect(prompt).toContain('章节')
    })

    it('should include language instruction for Chinese content', () => {
      const content = createMockContent({
        text: '这是一篇中文文章内容，包含很多中文字符和词汇。',
      })
      const prompt = getArticlePrompt(content, 'bullet', 'auto')
      expect(prompt).toContain('中文')
    })

    it('should respect explicit language setting', () => {
      const content = createMockContent()
      const prompt = getArticlePrompt(content, 'bullet', 'en')
      expect(prompt).toContain('English')
    })
  })

  describe('getYouTubePrompt', () => {
    it('should generate YouTube prompt with subtitles', () => {
      const content = createMockContent({
        type: 'youtube',
        title: 'Test Video',
        metadata: {
          channelName: 'Test Channel',
          duration: 'PT10M30S',
          subtitles: [
            { startTime: 0, endTime: 5, text: 'Hello everyone' },
            { startTime: 5, endTime: 10, text: 'Welcome to the video' },
          ],
        },
      })
      const prompt = getYouTubePrompt(content, 'auto')
      expect(prompt).toContain('视频内容摘要')
      expect(prompt).toContain('Test Channel')
      expect(prompt).toContain('[0:00]')
      expect(prompt).toContain('Hello everyone')
    })

    it('should fall back to text when no subtitles', () => {
      const content = createMockContent({
        type: 'youtube',
        title: 'Test Video',
      })
      const prompt = getYouTubePrompt(content, 'auto')
      expect(prompt).toContain('视频内容摘要')
      expect(prompt).toContain('未知')
    })
  })

  describe('getPaperPrompt', () => {
    it('should generate paper prompt', () => {
      const content = createMockContent({
        type: 'paper',
        title: 'A Research Paper',
        metadata: {
          author: 'John Doe',
          referenceCount: 42,
        },
      })
      const prompt = getPaperPrompt(content, 'auto')
      expect(prompt).toContain('学术论文')
      expect(prompt).toContain('John Doe')
      expect(prompt).toContain('42')
    })
  })

  describe('getPromptForContent', () => {
    it('should select YouTube prompt for YouTube content', () => {
      const content = createMockContent({ type: 'youtube' })
      const prompt = getPromptForContent(content, 'bullet', 'auto')
      expect(prompt).toContain('视频')
    })

    it('should select paper prompt for paper content', () => {
      const content = createMockContent({ type: 'paper' })
      const prompt = getPromptForContent(content, 'bullet', 'auto')
      expect(prompt).toContain('论文')
    })

    it('should select article prompt for default content', () => {
      const content = createMockContent({ type: 'article' })
      const prompt = getPromptForContent(content, 'bullet', 'auto')
      expect(prompt).toContain('网页内容')
    })
  })

  describe('renderTemplate', () => {
    it('should replace all variables', () => {
      const template = 'Title: {title}, Content: {content}, Domain: {domain}'
      const result = renderTemplate(template, {
        title: 'Test',
        content: 'Body',
        domain: 'example.com',
      })
      expect(result).toBe('Title: Test, Content: Body, Domain: example.com')
    })

    it('should leave unmatched variables unchanged', () => {
      const template = 'Title: {title}, Unknown: {unknown}'
      const result = renderTemplate(template, { title: 'Test' })
      expect(result).toBe('Title: Test, Unknown: {unknown}')
    })
  })
})
