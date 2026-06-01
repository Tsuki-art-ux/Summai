import React from 'react'
import type { SummaryMode } from '@/types'
import { MODE_LABELS } from '@/lib/constants'

interface ModeSelectorProps {
  value: SummaryMode
  onChange: (mode: SummaryMode) => void
  disabled?: boolean
}

export function ModeSelector({ value, onChange, disabled }: ModeSelectorProps) {
  const modes: SummaryMode[] = ['brief', 'bullet', 'detailed']

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-[var(--color-text-muted)]">
        📝 摘要模式
      </label>
      <div className="flex gap-1.5">
        {modes.map((mode) => (
          <button
            key={mode}
            onClick={() => onChange(mode)}
            disabled={disabled}
            className={`
              flex-1 py-1.5 px-2 rounded-md text-xs transition-colors
              ${value === mode
                ? 'bg-[var(--color-accent)] text-white font-medium'
                : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)] hover:bg-[var(--color-border)]'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            {MODE_LABELS[mode]?.label ?? mode}
          </button>
        ))}
      </div>
    </div>
  )
}
