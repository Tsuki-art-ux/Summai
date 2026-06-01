import React from 'react'
import type { SummaryResult } from '@/types'

interface HistoryListProps {
  history: SummaryResult[]
  onSelect: (item: SummaryResult) => void
  onDelete: (id: string) => void
  limit?: number
}

export function HistoryList({ history, onSelect, onDelete, limit = 5 }: HistoryListProps) {
  const items = history.slice(0, limit)

  if (items.length === 0) {
    return (
      <div className="text-center py-4 text-xs text-[var(--color-text-muted)]">
        暂无摘要历史
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-[var(--color-text-muted)]">
          ─── 最近摘要 ───
        </span>
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-2 p-2 rounded-md hover:bg-[var(--color-surface-alt)] cursor-pointer group transition-colors"
          onClick={() => onSelect(item)}
        >
          <div className="flex-1 min-w-0">
            <div className="text-xs text-[var(--color-text)] truncate">
              {item.title}
            </div>
            <div className="text-2xs text-[var(--color-text-muted)] flex items-center gap-1.5">
              <span>{item.domain}</span>
              <span>·</span>
              <span>{formatRelativeTime(item.createdAt)}</span>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(item.id)
            }}
            className="opacity-0 group-hover:opacity-100 text-[var(--color-text-muted)] hover:text-[var(--color-error)] transition-all p-1"
            title="删除"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return new Date(timestamp).toLocaleDateString('zh-CN')
}
