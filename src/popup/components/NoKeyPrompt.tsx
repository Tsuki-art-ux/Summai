import React from 'react'

interface NoKeyPromptProps {
  onOpenSettings: () => void
  onOpenOnboarding: () => void
}

export function NoKeyPrompt({ onOpenSettings, onOpenOnboarding }: NoKeyPromptProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 space-y-4">
      <div className="w-12 h-12 rounded-full bg-[var(--color-accent)]/10 flex items-center justify-center">
        <span className="text-2xl">🔑</span>
      </div>

      <div className="text-center space-y-1">
        <h3 className="text-sm font-medium text-[var(--color-text)]">配置 AI API Key</h3>
        <p className="text-xs text-[var(--color-text-muted)]">
          需要配置 OpenAI 或 Claude API Key 才能生成摘要
        </p>
      </div>

      <button
        onClick={onOpenOnboarding}
        className="w-full py-2.5 rounded-lg text-sm font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors"
      >
        快速配置
      </button>

      <button
        onClick={onOpenSettings}
        className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors"
      >
        手动设置 →
      </button>
    </div>
  )
}
