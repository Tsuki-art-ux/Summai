import React from 'react'
import type { SummaryError } from '@/types'
import { ERROR_MESSAGES } from '@/lib/constants'

interface ErrorDisplayProps {
  error: SummaryError
  onRetry?: () => void
  onOpenSettings?: () => void
}

export function ErrorDisplay({ error, onRetry, onOpenSettings }: ErrorDisplayProps) {
  const message = ERROR_MESSAGES[error.type] ?? error.message

  const isConfigError = ['no_api_key', 'invalid_api_key', 'api_quota_exceeded'].includes(error.type)

  return (
    <div className="rounded-lg border border-[var(--color-error)]/20 bg-[var(--color-error)]/5 p-3 space-y-2">
      <div className="flex items-start gap-2">
        <span className="text-[var(--color-error)] text-sm flex-shrink-0">⚠</span>
        <p className="text-xs text-[var(--color-text)]">{message}</p>
      </div>

      <div className="flex gap-2">
        {onRetry && !isConfigError && (
          <button
            onClick={onRetry}
            className="flex-1 py-1.5 rounded-md text-xs font-medium bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] transition-colors"
          >
            重试
          </button>
        )}
        {isConfigError && onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="flex-1 py-1.5 rounded-md text-xs font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors"
          >
            前往设置
          </button>
        )}
      </div>
    </div>
  )
}
