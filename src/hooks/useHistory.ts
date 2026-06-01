import { useCallback } from 'react'
import type { SummaryResult } from '@/types'
import { useAppStore } from '@/store'

/**
 * 历史记录 hook
 */
export function useHistory() {
  const store = useAppStore()

  const refreshHistory = useCallback(async () => {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_HISTORY',
      limit: store.settings.historyLimit,
    })
    if (response?.type === 'HISTORY_RESULT') {
      store.setHistory(response.history)
    }
  }, [])

  const searchHistory = useCallback(async (query: string) => {
    store.setSearchQuery(query)
  }, [])

  const deleteHistory = useCallback(async (ids: string[]) => {
    await chrome.runtime.sendMessage({ type: 'DELETE_HISTORY', ids })
    store.deleteFromHistory(ids)
  }, [])

  const clearAllHistory = useCallback(async () => {
    await chrome.runtime.sendMessage({ type: 'CLEAR_HISTORY' })
    store.clearHistory()
  }, [])

  return {
    history: store.getFilteredHistory(),
    recentHistory: store.getRecentHistory(20),
    searchQuery: store.searchQuery,
    searchHistory,
    deleteHistory,
    clearAllHistory,
    refreshHistory,
  }
}
