import React, { useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'

interface SummaryPreviewProps {
  summary: string
  isStreaming: boolean
}

export function SummaryPreview({ summary, isStreaming }: SummaryPreviewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [summary])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--color-text-muted)]">
          {isStreaming ? '生成中...' : '摘要结果'}
        </span>
        {isStreaming && (
          <span className="inline-flex items-center gap-1 text-2xs text-[var(--color-accent)]">
            <span className="w-1.5 h-1.5 bg-[var(--color-accent)] rounded-full animate-pulse" />
            流式输出
          </span>
        )}
      </div>
      <div
        ref={scrollRef}
        className="max-h-64 overflow-y-auto rounded-lg border border-[var(--color-border)] p-3 bg-[var(--color-surface)]"
      >
        <div className="prose prose-sm max-w-none text-xs text-[var(--color-text)]">
          <ReactMarkdown>{summary || (isStreaming ? '...' : '')}</ReactMarkdown>
        </div>
      </div>
    </div>
  )
}
