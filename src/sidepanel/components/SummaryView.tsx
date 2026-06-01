import React from 'react'
import ReactMarkdown from 'react-markdown'

interface SummaryViewProps {
  summary: string
  isStreaming: boolean
}

export function SummaryView({ summary, isStreaming }: SummaryViewProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[var(--color-text)]">
          摘要结果
        </span>
        {isStreaming && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-accent)]">
            <span className="w-2 h-2 bg-[var(--color-accent)] rounded-full animate-pulse" />
            生成中
          </span>
        )}
      </div>
      <div className="rounded-lg border border-[var(--color-border)] p-4 bg-[var(--color-surface)]">
        <div className="prose prose-sm max-w-none text-sm text-[var(--color-text)] leading-relaxed">
          <ReactMarkdown>
            {summary || (isStreaming ? '正在生成...' : '暂无摘要')}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  )
}
