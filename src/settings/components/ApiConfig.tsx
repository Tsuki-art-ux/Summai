import React, { useState } from 'react'
import type { ApiConfig, ApiProvider } from '@/types'
import { OPENAI_MODELS, CLAUDE_MODELS, DEFAULT_BASE_URLS } from '@/lib/constants'
import { maskKey, validateKeyFormat } from '@/lib/crypto'

interface ApiConfigFormProps {
  configs: ApiConfig[]
  activeId: string
  onSelect: (id: string) => void
  onAdd: (config: ApiConfig) => void
  onUpdate: (id: string, updates: Partial<ApiConfig>) => void
  onDelete: (id: string) => void
  onValidate: (config: ApiConfig) => Promise<{ isValid: boolean; error?: string }>
}

export function ApiConfigForm({
  configs,
  activeId,
  onSelect,
  onAdd,
  onUpdate,
  onDelete,
  onValidate,
}: ApiConfigFormProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [provider, setProvider] = useState<ApiProvider>('openai')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URLS.openai)
  const [model, setModel] = useState(OPENAI_MODELS[0])
  const [label, setLabel] = useState('')
  const [validating, setValidating] = useState(false)
  const [validationResult, setValidationResult] = useState<{ isValid: boolean; error?: string } | null>(null)

  const models = provider === 'openai' ? OPENAI_MODELS : CLAUDE_MODELS

  const handleProviderChange = (p: ApiProvider) => {
    setProvider(p)
    setBaseUrl(DEFAULT_BASE_URLS[p])
    setModel(p === 'openai' ? OPENAI_MODELS[0] : CLAUDE_MODELS[0])
    setValidationResult(null)
  }

  const handleSave = async () => {
    if (!validateKeyFormat(apiKey, provider)) {
      setValidationResult({ isValid: false, error: 'API Key 格式不正确' })
      return
    }

    const config: ApiConfig = {
      id: crypto.randomUUID(),
      provider,
      apiKey,
      baseUrl,
      model,
      label: label || `${provider} - ${model}`,
      isValid: false,
      lastValidatedAt: null,
    }

    // 先验证
    setValidating(true)
    const result = await onValidate(config)
    setValidating(false)

    config.isValid = result.isValid
    config.lastValidatedAt = result.isValid ? Date.now() : null

    if (result.isValid) {
      onAdd(config)
      onSelect(config.id)
      resetForm()
    } else {
      setValidationResult(result)
    }
  }

  const resetForm = () => {
    setIsAdding(false)
    setApiKey('')
    setLabel('')
    setValidationResult(null)
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-[var(--color-text)]">API 配置</h3>

      {/* 已配置列表 */}
      {configs.map((config) => (
        <div
          key={config.id}
          onClick={() => onSelect(config.id)}
          className={`
            p-3 rounded-lg border cursor-pointer transition-colors
            ${config.id === activeId
              ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/5'
              : 'border-[var(--color-border)] hover:border-[var(--color-accent)]/30'
            }
          `}
        >
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--color-text)]">
                  {config.label}
                </span>
                {config.isValid && <span className="text-2xs text-[var(--color-success)]">✓ 有效</span>}
                {!config.isValid && <span className="text-2xs text-[var(--color-warning)]">⚠ 未验证</span>}
              </div>
              <div className="text-2xs text-[var(--color-text-muted)] mt-0.5">
                {config.provider} · {config.model} · {maskKey(config.apiKey)}
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete(config.id)
              }}
              className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-error)] ml-2"
            >
              删除
            </button>
          </div>
        </div>
      ))}

      {/* 添加新配置 */}
      {isAdding ? (
        <div className="p-3 rounded-lg border border-dashed border-[var(--color-border)] space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--color-text-muted)]">提供商</label>
            <div className="flex gap-2">
              {(['openai', 'claude'] as ApiProvider[]).map((p) => (
                <button
                  key={p}
                  onClick={() => handleProviderChange(p)}
                  className={`
                    flex-1 py-1.5 rounded-md text-xs transition-colors
                    ${provider === p
                      ? 'bg-[var(--color-accent)] text-white'
                      : 'bg-[var(--color-surface-alt)] text-[var(--color-text-muted)]'
                    }
                  `}
                >
                  {p === 'openai' ? 'OpenAI' : 'Claude'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--color-text-muted)]">API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => { setApiKey(e.target.value); setValidationResult(null) }}
              placeholder={provider === 'openai' ? 'sk-...' : 'sk-ant-...'}
              className="w-full px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--color-text-muted)]">自定义地址</label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className="w-full px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--color-text-muted)]">模型</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
            >
              {models.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--color-text-muted)]">标签（可选）</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="我的 OpenAI"
              className="w-full px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
            />
          </div>

          {validationResult && !validationResult.isValid && (
            <p className="text-xs text-[var(--color-error)]">{validationResult.error}</p>
          )}

          <div className="flex gap-2">
            <button
              onClick={resetForm}
              className="flex-1 py-1.5 rounded-md text-xs border border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-alt)]"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={validating || !apiKey}
              className="flex-1 py-1.5 rounded-md text-xs bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
            >
              {validating ? '验证中...' : '保存并验证'}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="w-full py-2 rounded-lg text-xs border border-dashed border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors"
        >
          + 添加 API 配置
        </button>
      )}

      {/* 获取 Key 链接 */}
      <div className="flex gap-4 text-2xs text-[var(--color-text-muted)]">
        <span>没有 Key?</span>
        <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] hover:underline">
          获取 OpenAI Key
        </a>
        <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] hover:underline">
          获取 Claude Key
        </a>
      </div>
    </div>
  )
}
