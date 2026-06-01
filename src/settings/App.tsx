import React, { useEffect, useCallback } from 'react'
import type { ApiConfig, UserSettings } from '@/types'
import { useAppStore } from '@/store'
import { ApiConfigForm } from './components/ApiConfig'
import { SummaryPrefs } from './components/SummaryPrefs'
import { AdvancedSettings } from './components/AdvancedSettings'
import { DataManagement } from './components/DataManagement'

function Settings() {
  const store = useAppStore()

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' })
      if (response?.type === 'SETTINGS_RESULT') {
        store.setSettings(response.settings)
        store.setApiConfigs(response.apiConfigs)
      }
    } catch {
      // Background 未就绪，使用 store 默认值
    }
  }

  const handleUpdateSettings = useCallback(async (updates: Partial<UserSettings>) => {
    store.setSettings(updates)
    await chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings: updates })
  }, [])

  const handleAddConfig = useCallback(async (config: ApiConfig) => {
    const updated = [...store.apiConfigs, config]
    store.setApiConfigs(updated)
    await chrome.runtime.sendMessage({ type: 'UPDATE_API_CONFIG', configs: updated })
  }, [store.apiConfigs])

  const handleDeleteConfig = useCallback(async (id: string) => {
    const updated = store.apiConfigs.filter((c) => c.id !== id)
    store.setApiConfigs(updated)
    await chrome.runtime.sendMessage({ type: 'UPDATE_API_CONFIG', configs: updated })
  }, [store.apiConfigs])

  const handleSelectConfig = useCallback(async (id: string) => {
    store.setActiveApiConfig(id)
    await chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      settings: { activeApiConfigId: id },
    })
  }, [])

  const handleValidate = useCallback(async (config: ApiConfig) => {
    const response = await chrome.runtime.sendMessage({
      type: 'VALIDATE_API_KEY',
      config,
    })
    if (response?.type === 'VALIDATE_API_KEY_RESULT') {
      return { isValid: response.isValid, error: response.error }
    }
    return { isValid: false, error: '验证失败' }
  }, [])

  const handleDeleteAllHistory = useCallback(async () => {
    store.clearHistory()
    await chrome.runtime.sendMessage({ type: 'CLEAR_HISTORY' })
  }, [])

  const handleResetAll = useCallback(async () => {
    store.resetSettings()
    store.clearHistory()
    store.setApiConfigs([])
    await chrome.storage.local.clear()
    await chrome.runtime.sendMessage({ type: 'CLEAR_HISTORY' })
    await chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      settings: { onboardingCompleted: false },
    })
  }, [])

  return (
    <div className="min-h-screen bg-[var(--color-surface-alt)] p-6">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="text-lg font-bold text-[var(--color-text)]">Summai 设置</h1>

        <div className="bg-[var(--color-surface)] rounded-xl p-4 space-y-6 shadow-sm">
          <ApiConfigForm
            configs={store.apiConfigs}
            activeId={store.settings.activeApiConfigId}
            onSelect={handleSelectConfig}
            onAdd={handleAddConfig}
            onUpdate={() => {}}
            onDelete={handleDeleteConfig}
            onValidate={handleValidate}
          />
        </div>

        <div className="bg-[var(--color-surface)] rounded-xl p-4 space-y-6 shadow-sm">
          <SummaryPrefs
            settings={store.settings}
            onUpdate={handleUpdateSettings}
          />
        </div>

        <div className="bg-[var(--color-surface)] rounded-xl p-4 space-y-6 shadow-sm">
          <AdvancedSettings
            settings={store.settings}
            onUpdate={handleUpdateSettings}
          />
        </div>

        <div className="bg-[var(--color-surface)] rounded-xl p-4 space-y-6 shadow-sm">
          <DataManagement
            history={store.history}
            onDeleteAll={handleDeleteAllHistory}
            onResetAll={handleResetAll}
          />
        </div>
      </div>
    </div>
  )
}

export default Settings
