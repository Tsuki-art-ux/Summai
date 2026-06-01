import React from 'react'
import type { SummaryResult, ExportFormat } from '@/types'
import { exportToMarkdown } from '@/lib/export'
import { downloadExport } from '@/lib/export'

interface ExportActionsProps {
  result: SummaryResult
}

export function ExportActions({ result }: ExportActionsProps) {
  const handleCopy = () => {
    navigator.clipboard.writeText(result.summary).then(() => {
      // 简单反馈
      const btn = document.activeElement as HTMLButtonElement
      const original = btn.textContent
      btn.textContent = '已复制 ✓'
      setTimeout(() => {
        btn.textContent = original
      }, 1500)
    })
  }

  const handleExport = (format: ExportFormat) => {
    downloadExport([result], format)
  }

  const handleOpenOriginal = () => {
    window.open(result.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={handleOpenOriginal}
        className="flex-1 py-2 rounded-lg text-xs font-medium text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
      >
        打开原文
      </button>
      <button
        onClick={handleCopy}
        className="flex-1 py-2 rounded-lg text-xs font-medium text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
      >
        📋 复制摘要
      </button>
      <button
        onClick={() => handleExport('markdown')}
        className="flex-1 py-2 rounded-lg text-xs font-medium text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
      >
        导出 MD
      </button>
      <button
        onClick={() => handleExport('json')}
        className="flex-1 py-2 rounded-lg text-xs font-medium text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
      >
        导出 JSON
      </button>
    </div>
  )
}
