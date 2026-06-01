import { create } from 'zustand'
import type { SettingsSlice } from './slices/settings'
import type { HistorySlice } from './slices/history'
import type { GenerationSlice } from './slices/generation'
import { createSettingsSlice } from './slices/settings'
import { createHistorySlice } from './slices/history'
import { createGenerationSlice } from './slices/generation'
import { loadStorage, saveStorage } from '@/lib/storage'

export type AppStore = SettingsSlice & HistorySlice & GenerationSlice

export const useAppStore = create<AppStore>()((...a) => ({
  ...createSettingsSlice(...a),
  ...createHistorySlice(...a),
  ...createGenerationSlice(...a),
}))

/**
 * 从 chrome.storage 初始化 store
 */
export async function initializeStore(): Promise<void> {
  try {
    const data = await loadStorage()
    const store = useAppStore.getState()

    store.setSettings(data.settings)
    store.setApiConfigs(data.apiConfigs)
    store.setHistory(data.history)
  } catch {
    // 存储不可用时使用内存默认值
  }
}

/**
 * 将 store 持久化到 chrome.storage
 */
export async function persistStore(): Promise<void> {
  try {
    const store = useAppStore.getState()
    await saveStorage({
      settings: store.settings,
      apiConfigs: store.apiConfigs,
      history: store.history,
      extensionVersion: '1.0.0',
    })
  } catch {
    // 存储写入失败时丢弃
  }
}

/**
 * 监听 store 变化并自动持久化
 */
export function subscribeToStoreChanges(): () => void {
  return useAppStore.subscribe(() => {
    persistStore()
  })
}
