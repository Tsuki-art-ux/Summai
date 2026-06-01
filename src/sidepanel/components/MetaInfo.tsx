import React from 'react'
import type { SummaryResult } from '@/types'

interface MetaInfoProps {
  result: SummaryResult
}

export function MetaInfo({ result }: MetaInfoProps) {
  return (
    <div className="space-y-2">
      <span className="text-xs font-medium text-[var(--color-text-muted)]">
        ─── 元信息 ───
      </span>
      <div className="grid grid-cols-2 gap-2 text-xs text-[var(--color-text-muted)]">
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--color-text-muted)]">模型:</span>
          <span className="text-[var(--color-text)]">{result.model}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--color-text-muted)]">提供商:</span>
          <span className="text-[var(--color-text)]">{result.provider}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--color-text-muted)]">Token:</span>
          <span className="text-[var(--color-text)]">
            {result.tokenUsage.input.toLocaleString()} 入 / {result.tokenUsage.output.toLocaleString()} 出
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--color-text-muted)]">费用:</span>
          <span className="text-[var(--color-text)]">
            ${result.tokenUsage.estimatedCost.toFixed(6)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--color-text-muted)]">原文:</span>
          <span className="text-[var(--color-text)]">
            {result.originalWordCount.toLocaleString()} 字
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[var(--color-text-muted)]">质量:</span>
          <span className="text-[var(--color-text)]">
            {result.quality.score}/100 ({result.quality.confidence})
          </span>
        </div>
      </div>
    </div>
  )
}
