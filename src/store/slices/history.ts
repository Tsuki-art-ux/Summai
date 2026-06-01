import type { StateCreator } from 'zustand'
import type { SummaryResult } from '@/types'

export interface HistorySlice {
  history: SummaryResult[]
  searchQuery: string
  setHistory: (history: SummaryResult[]) => void
  addToHistory: (record: SummaryResult) => void
  deleteFromHistory: (ids: string[]) => void
  clearHistory: () => void
  setSearchQuery: (query: string) => void
  getFilteredHistory: () => SummaryResult[]
  getRecentHistory: (limit?: number) => SummaryResult[]
}

export const createHistorySlice: StateCreator<HistorySlice> = (set, get) => ({
  history: [],
  searchQuery: '',

  setHistory: (history) => {
    set({ history })
  },

  addToHistory: (record) => {
    set((state) => {
      // 去重：同 URL 保留最新
      const filtered = state.history.filter((r) => r.url !== record.url)
      const updated = [...filtered, record]
      // 按时间倒序
      updated.sort((a, b) => b.createdAt - a.createdAt)
      return { history: updated }
    })
  },

  deleteFromHistory: (ids) => {
    set((state) => ({
      history: state.history.filter((r) => !ids.includes(r.id)),
    }))
  },

  clearHistory: () => {
    set({ history: [] })
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query })
  },

  getFilteredHistory: () => {
    const { history, searchQuery } = get()
    if (!searchQuery.trim()) return history

    const q = searchQuery.toLowerCase()
    return history.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        r.url.toLowerCase().includes(q)
    )
  },

  getRecentHistory: (limit = 20) => {
    const { history } = get()
    return history.slice(0, limit)
  },
})
