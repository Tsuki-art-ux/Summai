import type { StateCreator } from 'zustand'
import type { UserSettings, ApiConfig } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/constants'

export interface SettingsSlice {
  settings: UserSettings
  apiConfigs: ApiConfig[]
  setSettings: (settings: Partial<UserSettings>) => void
  setApiConfigs: (configs: ApiConfig[]) => void
  addApiConfig: (config: ApiConfig) => void
  updateApiConfig: (id: string, updates: Partial<ApiConfig>) => void
  deleteApiConfig: (id: string) => void
  setActiveApiConfig: (id: string) => void
  getActiveApiConfig: () => ApiConfig | undefined
  resetSettings: () => void
}

export const createSettingsSlice: StateCreator<SettingsSlice> = (set, get) => ({
  settings: { ...DEFAULT_SETTINGS },
  apiConfigs: [],

  setSettings: (updates) => {
    set((state) => ({
      settings: { ...state.settings, ...updates },
    }))
  },

  setApiConfigs: (configs) => {
    set({ apiConfigs: configs })
  },

  addApiConfig: (config) => {
    set((state) => ({
      apiConfigs: [...state.apiConfigs, config],
    }))
  },

  updateApiConfig: (id, updates) => {
    set((state) => ({
      apiConfigs: state.apiConfigs.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }))
  },

  deleteApiConfig: (id) => {
    set((state) => ({
      apiConfigs: state.apiConfigs.filter((c) => c.id !== id),
      settings: state.settings.activeApiConfigId === id
        ? { ...state.settings, activeApiConfigId: '' }
        : state.settings,
    }))
  },

  setActiveApiConfig: (id) => {
    set((state) => ({
      settings: { ...state.settings, activeApiConfigId: id },
    }))
  },

  getActiveApiConfig: () => {
    const state = get()
    return state.apiConfigs.find(
      (c) => c.id === state.settings.activeApiConfigId
    )
  },

  resetSettings: () => {
    set({ settings: { ...DEFAULT_SETTINGS } })
  },
})
