import React from 'react'
import type { SummaryMode, UserSettings } from '@/types'
import { MODE_LABELS, HISTORY_LIMITS } from '@/lib/constants'

interface SummaryPrefsProps {
  settings: UserSettings
  onUpdate: (updates: Partial<UserSettings>) => void
}

export function SummaryPrefs({ settings, onUpdate }: SummaryPrefsProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-[var(--color-text)]">摘要偏好</h3>

      {/* 默认模式 */}
      <div className="space-y-1.5">
        <label className="text-xs text-[var(--color-text-muted)]">默认摘要模式</label>
        <div className="flex gap-2">
          {(['brief', 'bullet', 'detailed'] as SummaryMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onUpdate({ defaultMode: mode })}
              className={`
                flex-1 py-1.5 px-2 rounded-md text-xs transition-colors
                ${settings.defaultMode === mode
                  ? 'bg-[var(--color-accent)] text-white'
                  : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)] hover:bg-[var(--color-border)]'
                }
              `}
            >
              {MODE_LABELS[mode]?.label ?? mode}
            </button>
          ))}
        </div>
      </div>

      {/* 默认语言 */}
      <div className="space-y-1.5">
        <label className="text-xs text-[var(--color-text-muted)]">摘要语言</label>
        <select
          value={settings.defaultLanguage}
          onChange={(e) => onUpdate({ defaultLanguage: e.target.value as UserSettings['defaultLanguage'] })}
          className="w-full px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
        >
          <option value="auto">跟随原文</option>
          <option value="zh">中文</option>
          <option value="en">English</option>
          <option value="ja">日本語</option>
          <option value="ko">한국어</option>
        </select>
      </div>

      {/* 历史上限 */}
      <div className="space-y-1.5">
        <label className="text-xs text-[var(--color-text-muted)]">
          历史上限 ({settings.historyLimit} 条)
        </label>
        <input
          type="range"
          min={HISTORY_LIMITS.min}
          max={HISTORY_LIMITS.max}
          step={20}
          value={settings.historyLimit}
          onChange={(e) => onUpdate({ historyLimit: parseInt(e.target.value, 10) })}
          className="w-full"
        />
        <div className="flex justify-between text-2xs text-[var(--color-text-muted)]">
          <span>{HISTORY_LIMITS.min}</span>
          <span>{HISTORY_LIMITS.max}</span>
        </div>
      </div>
    </div>
  )
}
