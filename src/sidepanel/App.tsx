import React, { useEffect, useState } from 'react'
import type { SummaryResult } from '@/types'
import { SummaryView } from './components/SummaryView'
import { MetaInfo } from './components/MetaInfo'
import { ExportActions } from './components/ExportActions'

function SidePanel() {
  const [latestResult, setLatestResult] = useState<SummaryResult | null>(null)
  const [streamingText, setStreamingText] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)

  // 初始化加载最新摘要
  useEffect(() => {
    loadLatestSummary()
  }, [])

  async function loadLatestSummary() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_HISTORY',
        limit: 1,
      })
      if (response?.type === 'HISTORY_RESULT' && response.history.length > 0) {
        setLatestResult(response.history[0])
        setStreamingText(response.history[0].summary)
      }
    } catch {
      // 无历史记录时忽略
    }
  }

  // 监听流式消息
  useEffect(() => {
    const listener = (message: { type: string; token?: string; result?: SummaryResult }) => {
      switch (message.type) {
        case 'SUMMARY_STREAM_TOKEN':
          if (message.token) {
            setIsStreaming(true)
            setStreamingText((prev) => prev + message.token)
          }
          break
        case 'SUMMARY_COMPLETE':
          if (message.result) {
            setLatestResult(message.result)
            setStreamingText(message.result.summary)
            setIsStreaming(false)
          }
          break
        case 'SUMMARY_ERROR':
          setIsStreaming(false)
          break
      }
    }

    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  return (
    <div className="w-full min-h-screen p-4 space-y-4 bg-[var(--color-surface)]">
      {/* 标题栏 */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-semibold text-[var(--color-text)]">
          Summai
        </h1>
        <span className="text-xs text-[var(--color-text-muted)]">侧边栏</span>
      </div>

      {/* 无摘要状态 */}
      {!latestResult && !isStreaming && (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <span className="text-4xl">📄</span>
          <p className="text-sm text-[var(--color-text-muted)]">
            点击扩展图标生成摘要
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            或使用快捷键 Alt+Shift+S
          </p>
        </div>
      )}

      {/* 摘要展示 */}
      {(latestResult || isStreaming) && (
        <>
          {/* 页面标题 */}
          {latestResult && (
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[var(--color-text)]">
                {latestResult.title}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {latestResult.domain} · 原文 {latestResult.originalWordCount.toLocaleString()} 字
              </p>
            </div>
          )}

          {/* 摘要内容 */}
          <SummaryView summary={streamingText} isStreaming={isStreaming} />

          {/* 元信息 */}
          {latestResult && !isStreaming && (
            <MetaInfo result={latestResult} />
          )}

          {/* 操作按钮 */}
          {latestResult && !isStreaming && (
            <ExportActions result={latestResult} />
          )}
        </>
      )}
    </div>
  )
}

export default SidePanel
