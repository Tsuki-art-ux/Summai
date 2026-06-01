import React from 'react'

interface PageHeaderProps {
  title: string
  domain: string
  wordCount: number
  favIconUrl?: string
  quality?: {
    score: number
  }
}

export function PageHeader({ title, domain, wordCount, favIconUrl, quality }: PageHeaderProps) {
  return (
    <div className="flex items-start gap-3 p-3 bg-[var(--color-surface-alt)] rounded-lg">
      {favIconUrl && (
        <img
          src={favIconUrl}
          alt=""
          className="w-5 h-5 mt-0.5 rounded flex-shrink-0"
          onError={(e) => {
            ;(e.target as HTMLImageElement).style.display = 'none'
          }}
        />
      )}
      <div className="flex-1 min-w-0">
        <h2 className="text-sm font-medium text-[var(--color-text)] truncate">
          {title || '未知页面'}
        </h2>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-2xs text-[var(--color-text-muted)]">{domain}</span>
          <span className="text-2xs text-[var(--color-text-muted)]">
            {wordCount > 0 ? `${wordCount.toLocaleString()} 字` : ''}
          </span>
          {quality && (
            <span className="text-2xs">
              {quality.score >= 80 ? '✓' : quality.score >= 50 ? '⚠' : '✗'}
              <span className="ml-0.5 text-[var(--color-text-muted)]">{quality.score}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
