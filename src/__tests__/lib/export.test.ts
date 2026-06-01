import { describe, it, expect } from 'vitest'
import {
  exportToMarkdown,
  exportToJSON,
  exportToCSV,
  exportSummaries,
} from '@/lib/export'
import type { SummaryResult } from '@/types'

function createMockSummary(overrides: Partial<SummaryResult> = {}): SummaryResult {
  return {
    id: 'test-id-1',
    title: 'Test Article',
    url: 'https://example.com/article',
    domain: 'example.com',
    summary: '## Summary\n\nThis is a test summary.',
    mode: 'bullet',
    model: 'gpt-4o-mini',
    provider: 'openai',
    originalWordCount: 1000,
    tokenUsage: { input: 800, output: 200, estimatedCost: 0.0012 },
    quality: { score: 85, reason: 'test', confidence: 'high' },
    createdAt: 1700000000000,
    ...overrides,
  }
}

describe('export', () => {
  describe('exportToMarkdown', () => {
    it('should export summary as Markdown', () => {
      const summary = createMockSummary()
      const md = exportToMarkdown(summary)
      expect(md).toContain('# Test Article')
      expect(md).toContain('example.com')
      expect(md).toContain('## Summary')
      expect(md).toContain('Summai')
    })

    it('should include metadata', () => {
      const summary = createMockSummary()
      const md = exportToMarkdown(summary)
      expect(md).toContain('原文 1000 字')
      expect(md).toContain('gpt-4o-mini')
    })
  })

  describe('exportToJSON', () => {
    it('should export as valid JSON', () => {
      const summaries = [createMockSummary()]
      const json = exportToJSON(summaries)
      const parsed = JSON.parse(json)
      expect(parsed).toHaveLength(1)
      expect(parsed[0].title).toBe('Test Article')
      expect(parsed[0].id).toBe('test-id-1')
    })

    it('should include ISO timestamp', () => {
      const summaries = [createMockSummary()]
      const json = exportToJSON(summaries)
      const parsed = JSON.parse(json)
      expect(parsed[0].createdAtISO).toBeDefined()
    })

    it('should export multiple summaries', () => {
      const summaries = [
        createMockSummary({ id: '1', title: 'First' }),
        createMockSummary({ id: '2', title: 'Second' }),
      ]
      const json = exportToJSON(summaries)
      const parsed = JSON.parse(json)
      expect(parsed).toHaveLength(2)
    })
  })

  describe('exportToCSV', () => {
    it('should export as CSV with headers', () => {
      const summaries = [createMockSummary()]
      const csv = exportToCSV(summaries)
      const lines = csv.split('\n')
      expect(lines[0]).toContain('ID')
      expect(lines[0]).toContain('标题')
      expect(lines[1]).toContain('test-id-1')
      expect(lines[1]).toContain('Test Article')
    })

    it('should escape CSV values with commas', () => {
      const summaries = [createMockSummary({ title: 'Title, with comma' })]
      const csv = exportToCSV(summaries)
      expect(csv).toContain('"Title, with comma"')
    })
  })

  describe('exportSummaries', () => {
    it('should export in markdown format', () => {
      const summaries = [createMockSummary()]
      const result = exportSummaries(summaries, 'markdown')
      expect(result).toContain('# Test Article')
    })

    it('should export in JSON format', () => {
      const summaries = [createMockSummary()]
      const result = exportSummaries(summaries, 'json')
      expect(() => JSON.parse(result)).not.toThrow()
    })

    it('should export in CSV format', () => {
      const summaries = [createMockSummary()]
      const result = exportSummaries(summaries, 'csv')
      expect(result).toContain('ID')
    })
  })
})
