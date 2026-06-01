import React from 'react'

interface GenerateButtonProps {
  onClick: () => void
  onCancel: () => void
  isGenerating: boolean
  disabled?: boolean
}

export function GenerateButton({ onClick, onCancel, isGenerating, disabled }: GenerateButtonProps) {
  if (isGenerating) {
    return (
      <div className="space-y-2">
        <div className="w-full bg-[var(--color-accent)] text-white py-2 rounded-lg text-center text-sm font-medium">
          <span className="inline-flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle
                className="opacity-25"
                cx="12" cy="12" r="10"
                stroke="currentColor" strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            正在生成摘要...
          </span>
        </div>
        <button
          onClick={onCancel}
          className="w-full py-1.5 rounded-lg text-xs text-[var(--color-text-muted)] hover:text-[var(--color-error)] transition-colors"
        >
          取消
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        w-full py-2.5 rounded-lg text-sm font-medium transition-colors
        ${disabled
          ? 'bg-[var(--color-border)] text-[var(--color-text-muted)] cursor-not-allowed'
          : 'bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] cursor-pointer active:scale-[0.98]'
        }
      `}
    >
      生成摘要
    </button>
  )
}
