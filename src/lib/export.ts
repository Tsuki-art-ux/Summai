import type { SummaryResult, ExportFormat } from '@/types'

/**
 * 导出为 Markdown 格式
 */
export function exportToMarkdown(summary: SummaryResult): string {
  const lines: string[] = [
    `# ${summary.title}`,
    '',
    `> 来源：${summary.domain} · 原文 ${summary.originalWordCount} 字`,
    `> 生成时间：${formatDate(summary.createdAt)}`,
    `> 模型：${summary.model}`,
    '',
    summary.summary,
    '',
    '---',
    `*由 Summai 生成*`,
  ]

  return lines.join('\n')
}

/**
 * 导出多条记录为 JSON
 */
export function exportToJSON(summaries: SummaryResult[]): string {
  return JSON.stringify(
    summaries.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      domain: s.domain,
      summary: s.summary,
      mode: s.mode,
      model: s.model,
      originalWordCount: s.originalWordCount,
      tokenUsage: s.tokenUsage,
      createdAt: s.createdAt,
      createdAtISO: new Date(s.createdAt).toISOString(),
    })),
    null,
    2
  )
}

/**
 * 导出为 CSV 格式
 */
export function exportToCSV(summaries: SummaryResult[]): string {
  const headers = ['ID', '标题', 'URL', '域名', '模式', '模型', '原文词数', 'Token输入', 'Token输出', '预估费用', '创建时间']
  const rows = summaries.map((s) => [
    s.id,
    csvEscape(s.title),
    s.url,
    s.domain,
    s.mode,
    s.model,
    s.originalWordCount,
    s.tokenUsage.input,
    s.tokenUsage.output,
    s.tokenUsage.estimatedCost.toFixed(6),
    new Date(s.createdAt).toISOString(),
  ])

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
}

/**
 * 根据格式导出
 */
export function exportSummaries(summaries: SummaryResult[], format: ExportFormat): string {
  switch (format) {
    case 'markdown':
      return summaries.map((s) => exportToMarkdown(s)).join('\n\n---\n\n')
    case 'json':
      return exportToJSON(summaries)
    case 'csv':
      return exportToCSV(summaries)
    default:
      return exportToJSON(summaries)
  }
}

/**
 * 触发文件下载
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * 触发导出下载
 */
export function downloadExport(summaries: SummaryResult[], format: ExportFormat): void {
  const content = exportSummaries(summaries, format)
  const timestamp = new Date().toISOString().slice(0, 10)

  const configs: Record<ExportFormat, { filename: string; mimeType: string }> = {
    markdown: { filename: `summai-export-${timestamp}.md`, mimeType: 'text/markdown' },
    json: { filename: `summai-export-${timestamp}.json`, mimeType: 'application/json' },
    csv: { filename: `summai-export-${timestamp}.csv`, mimeType: 'text/csv' },
  }

  const config = configs[format]
  downloadFile(content, config.filename, config.mimeType)
}

// ---------- 内部辅助 ----------

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function csvEscape(text: string): string {
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}
