import type { StateCreator } from 'zustand'
import type { GenerationStatus, SummaryResult, SummaryError, ExtractedContent } from '@/types'

export interface GenerationSlice {
  status: GenerationStatus
  currentContent: ExtractedContent | null
  currentSummary: string
  currentResult: SummaryResult | null
  error: SummaryError | null
  abortController: AbortController | null

  setStatus: (status: GenerationStatus) => void
  setContent: (content: ExtractedContent | null) => void
  appendToken: (token: string) => void
  setSummaryResult: (result: SummaryResult) => void
  setError: (error: SummaryError | null) => void
  setAbortController: (controller: AbortController | null) => void
  reset: () => void
}

const initialState = {
  status: 'idle' as GenerationStatus,
  currentContent: null as ExtractedContent | null,
  currentSummary: '',
  currentResult: null as SummaryResult | null,
  error: null as SummaryError | null,
  abortController: null as AbortController | null,
}

export const createGenerationSlice: StateCreator<GenerationSlice> = (set) => ({
  ...initialState,

  setStatus: (status) => {
    set({ status })
  },

  setContent: (content) => {
    set({ currentContent: content })
  },

  appendToken: (token) => {
    set((state) => ({
      currentSummary: state.currentSummary + token,
    }))
  },

  setSummaryResult: (result) => {
    set({
      currentResult: result,
      currentSummary: result.summary,
      status: 'success',
    })
  },

  setError: (error) => {
    set({
      error,
      status: error ? 'error' : 'idle',
    })
  },

  setAbortController: (controller) => {
    set({ abortController: controller })
  },

  reset: () => {
    set({ ...initialState })
  },
})
