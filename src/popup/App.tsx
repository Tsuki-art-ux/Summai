import React, { useState, useEffect, useCallback } from 'react'
import type { SummaryMode, SummaryResult, ExtractedContent } from '@/types'
import { useAppStore } from '@/store'
import { useCurrentTab } from '@/hooks/useCurrentTab'
import { useExtraction } from '@/hooks/useExtraction'
import { useSummary } from '@/hooks/useSummary'
import { useHistory } from '@/hooks/useHistory'
import { PageHeader } from './components/PageHeader'
import { ModeSelector } from './components/ModeSelector'
import { GenerateButton } from './components/GenerateButton'
import { HistoryList } from './components/HistoryList'
import { SummaryPreview } from './components/SummaryPreview'
import { ErrorDisplay } from './components/ErrorDisplay'
import { NoKeyPrompt } from './components/NoKeyPrompt'
import { extractDomain, countWords } from '@/lib/extract'

type PopupView = 'main' | 'history' | 'result'

function Popup() {
  const store = useAppStore()
  const tab = useCurrentTab()
  const { extractContent } = useExtraction()
  const { status, currentSummary, currentResult, error, generateSummary, cancelGeneration } = useSummary()
  const { recentHistory, deleteHistory, refreshHistory } = useHistory()

  const [mode, setMode] = useState<SummaryMode>(store.settings.defaultMode)
  const [view, setView] = useState<PopupView>('main')
  const [selectedResult, setSelectedResult] = useState<SummaryResult | null>(null)
  const [extractedContent, setExtractedContent] = useState<ExtractedContent | null>(null)

  // 初始化加载
  useEffect(() => {
    refreshHistory()
    loadSettingsFromBackground()
  }, [])

  async function loadSettingsFromBackground() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' })
      if (response?.type === 'SETTINGS_RESULT') {
        store.setSettings(response.settings)
        store.setApiConfigs(response.apiConfigs)
        setMode(response.settings.defaultMode)
      }
    } catch {
      // Background 未就绪，使用 store 默认值
    }
  }

  const domain = tab.url ? extractDomain(tab.url) : ''
  const wordCount = extractedContent?.wordCount ?? 0
  const hasApiKey = store.apiConfigs.length > 0 && store.settings.activeApiConfigId

  // 打开设置页
  const openSettings = useCallback(() => {
    chrome.runtime.openOptionsPage()
  }, [])

  // 打开 Onboarding
  const openOnboarding = useCallback(() => {
    chrome.tabs.create({
      url: chrome.runtime.getURL('onboarding.html'),
    })
  }, [])

  // 生成摘要
  const handleGenerate = useCallback(async () => {
    if (!tab.id) return

    try {
      // 先提取内容
      store.setStatus('extracting')

      // 尝试通过 content script 提取
      let content: ExtractedContent | null = null

      try {
        const response = await chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_CONTENT' })
        if (response?.type === 'EXTRACT_CONTENT_RESULT') {
          content = response.data
        }
      } catch {
        // content script 未注入，使用 tab 信息作为回退
      }

      if (!content) {
        // 回退：使用页面标题和 URL
        content = {
          title: tab.title || '未知页面',
          text: '',
          url: tab.url || '',
          domain,
          wordCount: 0,
          charCount: 0,
          type: 'article',
          quality: { score: 20, reason: '无法注入内容脚本', confidence: 'low' },
          extractedAt: Date.now(),
        }
      }

      setExtractedContent(content)

      if (content.wordCount < 50 && content.text.length < 50) {
        store.setError({
          type: 'content_too_short',
          message: '页面内容过短',
          wordCount: content.wordCount,
        })
        return
      }

      // 生成摘要
      await generateSummary(content, mode)
      refreshHistory()
    } catch {
      store.setError({ type: 'unknown', message: '操作失败' })
    }
  }, [tab.id, tab.title, tab.url, domain, mode, generateSummary, refreshHistory])

  // 查看历史详情
  const handleSelectHistory = useCallback((item: SummaryResult) => {
    setSelectedResult(item)
    setView('result')
  }, [])

  // 打开 Side Panel 查看完整摘要
  const handleOpenSidePanel = useCallback(async () => {
    if (tab.id) {
      try {
        await chrome.runtime.sendMessage({
          type: 'OPEN_SIDE_PANEL',
          tabId: tab.id,
        })
      } catch {
        // Side Panel 不可用
      }
    }
  }, [tab.id])

  // 监听来自 Background 的流式消息
  useEffect(() => {
    const listener = (message: { type: string; token?: string; result?: SummaryResult; error?: unknown }) => {
      if (message.type === 'SUMMARY_STREAM_TOKEN' && message.token) {
        store.appendToken(message.token)
      } else if (message.type === 'SUMMARY_COMPLETE' && message.result) {
        store.setSummaryResult(message.result)
      } else if (message.type === 'SUMMARY_ERROR' && message.error) {
        store.setError(message.error as any)
      }
    }

    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  // 渲染不同视图
  if (view === 'result' && selectedResult) {
    return (
      <div className="w-[380px] min-h-[500px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setView('main')}
            className="text-xs text-[var(--color-accent)] hover:underline"
          >
            ← 返回
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(selectedResult.summary)
            }}
            className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent)]"
          >
            📋 复制
          </button>
        </div>

        <SummaryPreview summary={selectedResult.summary} isStreaming={false} />

        <div className="text-2xs text-[var(--color-text-muted)] space-y-0.5">
          <div>模型: {selectedResult.model}</div>
          <div>Token: {selectedResult.tokenUsage.input.toLocaleString()} 入 / {selectedResult.tokenUsage.output.toLocaleString()} 出</div>
          <div>费用: ${selectedResult.tokenUsage.estimatedCost.toFixed(6)}</div>
        </div>

        <div className="flex gap-2">
          <a
            href={selectedResult.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-1.5 rounded-md text-xs text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)]"
          >
            打开原文
          </a>
          <button
            onClick={() => {
              const md = `# ${selectedResult.title}\n\n${selectedResult.summary}`
              navigator.clipboard.writeText(md)
            }}
            className="flex-1 py-1.5 rounded-md text-xs text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)]"
          >
            导出 Markdown
          </button>
        </div>
      </div>
    )
  }

  if (view === 'history') {
    return (
      <div className="w-[380px] min-h-[500px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setView('main')}
            className="text-xs text-[var(--color-accent)] hover:underline"
          >
            ← 返回
          </button>
          <span className="text-xs text-[var(--color-text-muted)]">
            {recentHistory.length} 条记录
          </span>
        </div>

        <HistoryList
          history={recentHistory}
          onSelect={handleSelectHistory}
          onDelete={deleteHistory}
          limit={20}
        />
      </div>
    )
  }

  // 主视图
  return (
    <div className="w-[380px] min-h-[500px] p-4 space-y-3">
      {/* 顶部栏 */}
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold text-[var(--color-text)]">Summai</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView('history')}
            className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent)]"
            title="历史记录"
          >
            📋
          </button>
          <button
            onClick={openSettings}
            className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent)]"
            title="设置"
          >
            ⚙️
          </button>
        </div>
      </div>

      {/* 无 API Key 引导 */}
      {!hasApiKey && status === 'idle' && (
        <NoKeyPrompt onOpenSettings={openSettings} onOpenOnboarding={openOnboarding} />
      )}

      {/* 有 API Key - 主界面 */}
      {hasApiKey && (
        <>
          {/* 页面信息 */}
          <PageHeader
            title={extractedContent?.title ?? tab.title}
            domain={domain}
            wordCount={wordCount}
            favIconUrl={tab.favIconUrl}
            quality={extractedContent?.quality}
          />

          {/* 摘要模式选择 */}
          <ModeSelector
            value={mode}
            onChange={setMode}
            disabled={status === 'generating' || status === 'extracting'}
          />

          {/* 生成按钮 */}
          {(status === 'idle' || status === 'success' || status === 'error') && (
            <GenerateButton
              onClick={handleGenerate}
              onCancel={cancelGeneration}
              isGenerating={false}
            />
          )}

          {(status === 'extracting' || status === 'generating') && (
            <GenerateButton
              onClick={handleGenerate}
              onCancel={cancelGeneration}
              isGenerating={true}
            />
          )}

          {/* 提取中提示 */}
          {status === 'extracting' && (
            <div className="text-center text-xs text-[var(--color-text-muted)]">
              正在提取页面内容...
            </div>
          )}

          {/* 流式摘要预览 */}
          {(status === 'generating' || status === 'success') && currentSummary && (
            <SummaryPreview
              summary={currentSummary}
              isStreaming={status === 'generating'}
            />
          )}

          {/* 成功后操作 */}
          {status === 'success' && currentResult && (
            <div className="flex gap-2">
              <button
                onClick={handleOpenSidePanel}
                className="flex-1 py-1.5 rounded-md text-xs text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)]"
              >
                查看完整摘要
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(currentResult.summary)
                }}
                className="flex-1 py-1.5 rounded-md text-xs text-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)]"
              >
                📋 复制
              </button>
            </div>
          )}

          {/* 错误展示 */}
          {status === 'error' && error && (
            <ErrorDisplay
              error={error}
              onRetry={handleGenerate}
              onOpenSettings={openSettings}
            />
          )}

          {/* 最近历史 */}
          {status === 'idle' && recentHistory.length > 0 && (
            <HistoryList
              history={recentHistory}
              onSelect={handleSelectHistory}
              onDelete={deleteHistory}
              limit={5}
            />
          )}
        </>
      )}
    </div>
  )
}

export default Popup
