import React, { useState } from 'react'
import type { SummaryResult, ExportFormat } from '@/types'
import { downloadExport } from '@/lib/export'

interface DataManagementProps {
  history: SummaryResult[]
  onDeleteAll: () => void
  onResetAll: () => void
}

export function DataManagement({ history, onDeleteAll, onResetAll }: DataManagementProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const handleExport = (format: ExportFormat) => {
    if (history.length === 0) return
    downloadExport(history, format)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-[var(--color-text)]">数据管理</h3>

      {/* 导出 */}
      <div className="space-y-2">
        <label className="text-xs text-[var(--color-text-muted)]">
          导出所有历史 ({history.length} 条)
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('markdown')}
            disabled={history.length === 0}
            className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] disabled:opacity-50"
          >
            Markdown
          </button>
          <button
            onClick={() => handleExport('json')}
            disabled={history.length === 0}
            className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] disabled:opacity-50"
          >
            JSON
          </button>
          <button
            onClick={() => handleExport('csv')}
            disabled={history.length === 0}
            className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] disabled:opacity-50"
          >
            CSV
          </button>
        </div>
      </div>

      {/* 清除历史 */}
      <div className="space-y-2">
        {confirmDelete ? (
          <div className="p-3 rounded-lg border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 space-y-2">
            <p className="text-xs text-[var(--color-text)]">确定要清除所有摘要历史吗？此操作不可恢复。</p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text-muted)]"
              >
                取消
              </button>
              <button
                onClick={() => { onDeleteAll(); setConfirmDelete(false) }}
                className="flex-1 py-1.5 rounded-md text-xs bg-[var(--color-error)] text-white hover:opacity-90"
              >
                确认清除
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            disabled={history.length === 0}
            className="w-full py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-error)] hover:border-[var(--color-error)]/30 disabled:opacity-50"
          >
            清除所有历史
          </button>
        )}
      </div>

      {/* 重置所有设置 */}
      <div className="space-y-2">
        {confirmReset ? (
          <div className="p-3 rounded-lg border border-[var(--color-error)]/30 bg-[var(--color-error)]/5 space-y-2">
            <p className="text-xs text-[var(--color-text)]">确定要重置所有设置吗？这将清除 API Key、历史和偏好。</p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text-muted)]"
              >
                取消
              </button>
              <button
                onClick={() => { onResetAll(); setConfirmReset(false) }}
                className="flex-1 py-1.5 rounded-md text-xs bg-[var(--color-error)] text-white hover:opacity-90"
              >
                确认重置
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full py-1.5 rounded-md text-xs border border-[var(--color-error)]/20 text-[var(--color-error)] hover:bg-[var(--color-error)]/5"
          >
            重置所有设置
          </button>
        )}
      </div>

      {/* 关于 */}
      <div className="pt-4 border-t border-[var(--color-border)] space-y-1 text-2xs text-[var(--color-text-muted)]">
        <p>Summai v1.0.0</p>
        <div className="flex gap-3">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-accent)] hover:underline"
          >
            GitHub
          </a>
          <a
            href="https://github.com/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-accent)] hover:underline"
          >
            反馈
          </a>
        </div>
      </div>
    </div>
  )
}
