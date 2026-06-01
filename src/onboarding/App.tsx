import React, { useState } from 'react'
import type { ApiProvider, ApiConfig } from '@/types'
import { OPENAI_MODELS, CLAUDE_MODELS, DEFAULT_BASE_URLS } from '@/lib/constants'
import { validateKeyFormat } from '@/lib/crypto'

function Onboarding() {
  const [step, setStep] = useState(1)
  const [provider, setProvider] = useState<ApiProvider>('openai')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URLS.openai)
  const [model, setModel] = useState(OPENAI_MODELS[0])
  const [validating, setValidating] = useState(false)
  const [error, setError] = useState('')

  const models = provider === 'openai' ? OPENAI_MODELS : CLAUDE_MODELS

  const handleProviderChange = (p: ApiProvider) => {
    setProvider(p)
    setBaseUrl(DEFAULT_BASE_URLS[p])
    setModel(p === 'openai' ? OPENAI_MODELS[0] : CLAUDE_MODELS[0])
    setError('')
  }

  const handleValidateAndSave = async () => {
    if (!validateKeyFormat(apiKey, provider)) {
      setError('API Key 格式不正确')
      return
    }

    setValidating(true)
    setError('')

    const config: ApiConfig = {
      id: crypto.randomUUID(),
      provider,
      apiKey,
      baseUrl,
      model,
      label: `${provider} - ${model}`,
      isValid: false,
      lastValidatedAt: null,
    }

    try {
      // 通过 Background 验证
      const response = await chrome.runtime.sendMessage({
        type: 'VALIDATE_API_KEY',
        config,
      })

      if (response?.type === 'VALIDATE_API_KEY_RESULT') {
        config.isValid = response.isValid
        config.lastValidatedAt = response.isValid ? Date.now() : null

        if (!response.isValid) {
          setError(response.error || 'API Key 验证失败')
          setValidating(false)
          return
        }
      }

      // 保存配置
      const settingsResponse = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' })
      const existingConfigs: ApiConfig[] = settingsResponse?.apiConfigs ?? []

      const updatedConfigs = [...existingConfigs, config]
      await chrome.runtime.sendMessage({
        type: 'UPDATE_API_CONFIG',
        configs: updatedConfigs,
      })
      await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        settings: {
          activeApiConfigId: config.id,
          onboardingCompleted: true,
        },
      })
      await chrome.runtime.sendMessage({ type: 'ONBOARDING_COMPLETED' })

      setValidating(false)
      setStep(3)
    } catch (err) {
      setError(err instanceof Error ? err.message : '配置保存失败')
      setValidating(false)
    }
  }

  const handleSkip = async () => {
    await chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      settings: { onboardingCompleted: true },
    })
    await chrome.runtime.sendMessage({ type: 'ONBOARDING_COMPLETED' })
    window.close()
  }

  return (
    <div className="min-h-screen bg-[var(--color-surface)] flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        {/* Step 1: 欢迎 */}
        {step === 1 && (
          <div className="text-center space-y-6">
            <div className="text-6xl">📄</div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-[var(--color-text)]">Welcome to Summai</h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                AI 一键总结任何网页内容，支持通用网页、YouTube 视频、论文等多种场景
              </p>
            </div>

            <div className="space-y-3 text-left">
              {[
                { icon: '⚡', text: '一键生成结构化摘要' },
                { icon: '🔒', text: '隐私优先，无后端服务器' },
                { icon: '🎬', text: '支持 YouTube 视频字幕摘要' },
                { icon: '📝', text: '三种模式：简要/要点/详细' },
              ].map((feature) => (
                <div key={feature.text} className="flex items-center gap-3 p-2 rounded-lg bg-[var(--color-surface-alt)]">
                  <span className="text-lg">{feature.icon}</span>
                  <span className="text-xs text-[var(--color-text)]">{feature.text}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <button
                onClick={() => setStep(2)}
                className="w-full py-2.5 rounded-lg text-sm font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors"
              >
                开始配置
              </button>
              <button
                onClick={handleSkip}
                className="w-full py-2 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent)]"
              >
                稍后配置
              </button>
            </div>
          </div>
        )}

        {/* Step 2: API 配置 */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="text-center space-y-1">
              <h2 className="text-base font-semibold text-[var(--color-text)]">配置 AI API Key</h2>
              <p className="text-xs text-[var(--color-text-muted)]">选择你的 AI 提供商并输入 API Key</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[var(--color-text-muted)]">提供商</label>
              <div className="flex gap-2">
                {(['openai', 'claude'] as ApiProvider[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => handleProviderChange(p)}
                    className={`
                      flex-1 py-2 rounded-lg text-sm transition-colors
                      ${provider === p
                        ? 'bg-[var(--color-accent)] text-white font-medium'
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
                onChange={(e) => { setApiKey(e.target.value); setError('') }}
                placeholder={provider === 'openai' ? 'sk-...' : 'sk-ant-...'}
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] text-sm bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[var(--color-text-muted)]">模型</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] text-sm bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-accent)]"
              >
                {models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {error && (
              <p className="text-xs text-[var(--color-error)]">{error}</p>
            )}

            <div className="flex gap-2 text-2xs text-[var(--color-text-muted)] justify-center">
              <span>没有 Key?</span>
              {provider === 'openai' ? (
                <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] hover:underline">
                  获取 OpenAI Key →
                </a>
              ) : (
                <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] hover:underline">
                  获取 Claude Key →
                </a>
              )}
            </div>

            <div className="space-y-2">
              <button
                onClick={handleValidateAndSave}
                disabled={validating || !apiKey}
                className="w-full py-2.5 rounded-lg text-sm font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50 transition-colors"
              >
                {validating ? '验证中...' : '保存并继续'}
              </button>
              <button
                onClick={() => setStep(1)}
                className="w-full py-2 text-xs text-[var(--color-text-muted)]"
              >
                ← 返回
              </button>
            </div>
          </div>
        )}

        {/* Step 3: 完成 */}
        {step === 3 && (
          <div className="text-center space-y-6">
            <div className="text-6xl">🎉</div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-[var(--color-text)]">配置完成！</h2>
              <p className="text-sm text-[var(--color-text-muted)]">
                你已成功配置 Summai。现在可以在任意网页点击扩展图标生成摘要。
              </p>
            </div>

            <div className="space-y-2 text-xs text-[var(--color-text-muted)]">
              <p>💡 快捷键: Alt+Shift+S 一键生成摘要</p>
              <p>⚙️ 可在设置中更改模型和偏好</p>
            </div>

            <button
              onClick={() => window.close()}
              className="w-full py-2.5 rounded-lg text-sm font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors"
            >
              开始使用
            </button>
          </div>
        )}

        {/* 进度指示 */}
        <div className="flex items-center justify-center gap-2 pt-4">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`
                w-2 h-2 rounded-full transition-colors
                ${step === s ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-border)]'}
                ${step > s ? 'bg-[var(--color-success)]' : ''}
              `}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default Onboarding
