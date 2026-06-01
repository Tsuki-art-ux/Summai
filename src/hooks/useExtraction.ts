import { useCallback } from 'react'
import type { ExtractedContent, SummaryError, Result } from '@/types'

/**
 * 触发内容提取
 */
export function useExtraction() {
  const extractContent = useCallback(
    async (tabId: number): Promise<Result<ExtractedContent>> => {
      try {
        // 发消息让 Background 触发 content script 提取
        const response = await chrome.tabs.sendMessage(tabId, {
          type: 'EXTRACT_CONTENT',
        })

        if (response?.type === 'EXTRACT_CONTENT_RESULT') {
          return { ok: true, data: response.data }
        }

        if (response?.type === 'EXTRACT_CONTENT_ERROR') {
          return { ok: false, error: response.error }
        }

        // 如果 content script 未响应，通过 Background 提取
        const bgResponse = await chrome.runtime.sendMessage({
          type: 'GENERATE_SUMMARY',
          content: null,
          mode: 'bullet',
        })

        if (bgResponse?.type === 'EXTRACT_CONTENT_RESULT') {
          return { ok: true, data: bgResponse.data }
        }

        return {
          ok: false,
          error: { type: 'extraction_failed', message: '无法提取页面内容', quality: 0 },
        }
      } catch {
        // Content script 未注入，通过 Background scripting 提取
        return {
          ok: false,
          error: { type: 'extraction_failed', message: '请刷新页面后重试', quality: 0 },
        }
      }
    },
    []
  )

  return { extractContent }
}
