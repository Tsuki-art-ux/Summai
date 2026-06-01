import type { StorageSchema, SummaryResult, ApiConfig, UserSettings } from '@/types'
import { DEFAULT_SETTINGS } from './constants'
import { encrypt, decrypt } from './crypto'

const STORAGE_KEY = 'summai_data'

/**
 * 获取默认存储结构
 */
function getDefaultStorage(): StorageSchema {
  return {
    apiConfigs: [],
    settings: { ...DEFAULT_SETTINGS },
    history: [],
    extensionVersion: '1.0.0',
  }
}

/**
 * 加载所有存储数据
 */
export async function loadStorage(): Promise<StorageSchema> {
  const result = await chrome.storage.local.get(STORAGE_KEY)
  const data = result[STORAGE_KEY] as StorageSchema | undefined

  if (!data) {
    return getDefaultStorage()
  }

  // 解密 API Keys
  if (data.apiConfigs) {
    data.apiConfigs = data.apiConfigs.map((config) => ({
      ...config,
      apiKey: decrypt(config.apiKey),
    }))
  }

  return data
}

/**
 * 保存所有存储数据
 */
export async function saveStorage(data: StorageSchema): Promise<void> {
  // 加密 API Keys 再存储
  const toSave: StorageSchema = {
    ...data,
    apiConfigs: data.apiConfigs.map((config) => ({
      ...config,
      apiKey: encrypt(config.apiKey),
    })),
  }

  await chrome.storage.local.set({ [STORAGE_KEY]: toSave })
}

// ---------- 设置操作 ----------

export async function loadSettings(): Promise<UserSettings> {
  const data = await loadStorage()
  return data.settings
}

export async function saveSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
  const data = await loadStorage()
  const updated = { ...data.settings, ...settings }
  data.settings = updated
  await saveStorage(data)
  return updated
}

// ---------- API 配置操作 ----------

export async function loadApiConfigs(): Promise<ApiConfig[]> {
  const data = await loadStorage()
  return data.apiConfigs
}

export async function saveApiConfigs(configs: ApiConfig[]): Promise<void> {
  const data = await loadStorage()
  data.apiConfigs = configs
  await saveStorage(data)
}

export async function addApiConfig(config: ApiConfig): Promise<void> {
  const data = await loadStorage()
  data.apiConfigs.push(config)
  await saveStorage(data)
}

export async function updateApiConfig(id: string, updates: Partial<ApiConfig>): Promise<void> {
  const data = await loadStorage()
  const index = data.apiConfigs.findIndex((c) => c.id === id)
  if (index !== -1) {
    data.apiConfigs[index] = { ...data.apiConfigs[index], ...updates }
    await saveStorage(data)
  }
}

export async function deleteApiConfig(id: string): Promise<void> {
  const data = await loadStorage()
  data.apiConfigs = data.apiConfigs.filter((c) => c.id !== id)
  if (data.settings.activeApiConfigId === id) {
    data.settings.activeApiConfigId = ''
  }
  await saveStorage(data)
}

// ---------- 历史记录操作 ----------

export async function getHistory(limit?: number, query?: string): Promise<SummaryResult[]> {
  const data = await loadStorage()
  let results = data.history

  // 全文搜索
  if (query && query.trim()) {
    const q = query.toLowerCase()
    results = results.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        r.url.toLowerCase().includes(q)
    )
  }

  // 按时间倒序
  results.sort((a, b) => b.createdAt - a.createdAt)

  // 限制条数
  if (limit && limit > 0) {
    results = results.slice(0, limit)
  }

  return results
}

export async function addToHistory(record: SummaryResult): Promise<void> {
  const data = await loadStorage()

  // 去重：同 URL 保留最新
  data.history = data.history.filter((r) => r.url !== record.url)

  // 添加新记录
  data.history.push(record)

  // 限制条数
  const limit = data.settings.historyLimit
  if (data.history.length > limit) {
    data.history.sort((a, b) => b.createdAt - a.createdAt)
    data.history = data.history.slice(0, limit)
  }

  await saveStorage(data)
}

export async function deleteHistory(ids: string[]): Promise<void> {
  const data = await loadStorage()
  data.history = data.history.filter((r) => !ids.includes(r.id))
  await saveStorage(data)
}

export async function clearHistory(): Promise<void> {
  const data = await loadStorage()
  data.history = []
  await saveStorage(data)
}

/**
 * 清除所有数据
 */
export async function clearAllData(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEY)
}

/**
 * 初始化默认存储（首次安装时）
 */
export async function initializeStorage(): Promise<void> {
  const existing = await chrome.storage.local.get(STORAGE_KEY)
  if (!existing[STORAGE_KEY]) {
    await saveStorage(getDefaultStorage())
  }
}
