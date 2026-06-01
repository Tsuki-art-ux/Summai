import { useCallback } from 'react'
import type { ExtractedContent, SummaryResult, SummaryError, SummaryMode } from '@/types'
import { useAppStore } from '@/store'

/**
 * 摘要生成 hook
 */
export function useSummary() {
  const store = useAppStore()

  const generateSummary = useCallback(
    async (content: ExtractedContent, mode: SummaryMode) => {
      // 重置状态
      store.reset()
      store.setContent(content)
      store.setStatus('generating')

      // 发消息给 Background
      try {
        const response = await chrome.runtime.sendMessage({
          type: 'GENERATE_SUMMARY',
          content,
          mode,
        })

        if (response?.type === 'SUMMARY_COMPLETE') {
          store.setSummaryResult(response.result)
        } else if (response?.type === 'SUMMARY_ERROR') {
          store.setError(response.error)
        }
      } catch (err) {
        store.setError({
          type: 'unknown',
          message: err instanceof Error ? err.message : '摘要生成失败',
        })
      }
    },
    []
  )

  const cancelGeneration = useCallback(async () => {
    await chrome.runtime.sendMessage({ type: 'CANCEL_GENERATION' })
    store.reset()
  }, [])

  return {
    status: store.status,
    currentSummary: store.currentSummary,
    currentResult: store.currentResult,
    error: store.error,
    generateSummary,
    cancelGeneration,
  }
}
