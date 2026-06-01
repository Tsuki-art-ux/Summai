import React, { useState } from 'react'
import type { UserSettings } from '@/types'

interface AdvancedSettingsProps {
  settings: UserSettings
  onUpdate: (updates: Partial<UserSettings>) => void
}

export function AdvancedSettings({ settings, onUpdate }: AdvancedSettingsProps) {
  const [editingPrompt, setEditingPrompt] = useState(false)
  const [promptDraft, setPromptDraft] = useState(settings.customPrompt ?? '')

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-[var(--color-text)]">高级设置</h3>

      {/* Max Tokens */}
      <div className="space-y-1.5">
        <label className="text-xs text-[var(--color-text-muted)]">
          最大 Token: {settings.maxTokens.toLocaleString()}
        </label>
        <input
          type="range"
          min={1024}
          max={16384}
          step={512}
          value={settings.maxTokens}
          onChange={(e) => onUpdate({ maxTokens: parseInt(e.target.value, 10) })}
          className="w-full"
        />
        <div className="flex justify-between text-2xs text-[var(--color-text-muted)]">
          <span>1,024</span>
          <span>16,384</span>
        </div>
      </div>

      {/* Temperature */}
      <div className="space-y-1.5">
        <label className="text-xs text-[var(--color-text-muted)]">
          温度: {settings.temperature.toFixed(1)}
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={settings.temperature}
          onChange={(e) => onUpdate({ temperature: parseFloat(e.target.value) })}
          className="w-full"
        />
        <div className="flex justify-between text-2xs text-[var(--color-text-muted)]">
          <span>精确 (0)</span>
          <span>创意 (1)</span>
        </div>
      </div>

      {/* 自定义 Prompt */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs text-[var(--color-text-muted)]">自定义 Prompt</label>
          <button
            onClick={() => setEditingPrompt(!editingPrompt)}
            className="text-2xs text-[var(--color-accent)] hover:underline"
          >
            {editingPrompt ? '收起' : '编辑'}
          </button>
        </div>

        {editingPrompt && (
          <div className="space-y-2">
            <p className="text-2xs text-[var(--color-text-muted)]">
              可用变量: {'{title}'}, {'{content}'}, {'{domain}'}, {'{language}'}, {'{wordCount}'}, {'{mode}'}
            </p>
            <textarea
              value={promptDraft}
              onChange={(e) => setPromptDraft(e.target.value)}
              rows={8}
              placeholder="留空使用默认 Prompt..."
              className="w-full px-3 py-2 rounded-md border border-[var(--color-border)] text-xs bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)] font-mono resize-y"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onUpdate({ customPrompt: promptDraft || null })
                  setEditingPrompt(false)
                }}
                className="flex-1 py-1.5 rounded-md text-xs bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)]"
              >
                保存
              </button>
              <button
                onClick={() => {
                  setPromptDraft('')
                  onUpdate({ customPrompt: null })
                }}
                className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text-muted)]"
              >
                重置为默认
              </button>
            </div>
          </div>
        )}

        {!editingPrompt && settings.customPrompt && (
          <p className="text-2xs text-[var(--color-success)]">✓ 已配置自定义 Prompt</p>
        )}
      </div>
    </div>
  )
}
