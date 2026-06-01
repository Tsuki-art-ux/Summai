import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAppStore } from '@/store'
import { initializeStore } from '@/store'
import type { SummaryResult, ApiConfig, UserSettings } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/constants'

// Mock chrome.storage + reset store between tests
beforeEach(() => {
  const storage: Record<string, unknown> = {}
  vi.mocked(chrome.storage.local.get).mockImplementation(async (key) => {
    if (typeof key === 'string') return { [key]: storage[key] }
    const result: Record<string, unknown> = {}
    const keys = key as string[]
    for (const k of keys) {
      if (storage[k] !== undefined) result[k] = storage[k]
    }
    return result
  })
  vi.mocked(chrome.storage.local.set).mockImplementation(async (items) => {
    Object.assign(storage, items)
  })
  vi.mocked(chrome.storage.local.remove).mockImplementation(async (key) => {
    if (typeof key === 'string') delete storage[key]
  })
  vi.mocked(chrome.storage.local.clear).mockImplementation(async () => {
    for (const k of Object.keys(storage)) delete storage[k]
  })

  // Reset Zustand store to clean state
  const s = useAppStore.getState()
  s.setApiConfigs([])
  s.clearHistory()
  s.setSearchQuery('')
  s.reset()
  s.setSettings({ ...DEFAULT_SETTINGS })
})

function createMockSummary(overrides: Partial<SummaryResult> = {}): SummaryResult {
  return {
    id: crypto.randomUUID(),
    title: 'Test Article',
    url: 'https://example.com/article',
    domain: 'example.com',
    summary: '## Summary\n\nKey points here.',
    mode: 'bullet',
    model: 'gpt-4o-mini',
    provider: 'openai',
    originalWordCount: 1000,
    tokenUsage: { input: 800, output: 200, estimatedCost: 0.001 },
    quality: { score: 85, reason: 'test', confidence: 'high' },
    createdAt: Date.now(),
    ...overrides,
  }
}

describe('Store Integration', () => {
  it('should initialize with default settings', () => {
    const state = useAppStore.getState()
    expect(state.settings.defaultMode).toBe(DEFAULT_SETTINGS.defaultMode)
    expect(state.settings.defaultLanguage).toBe(DEFAULT_SETTINGS.defaultLanguage)
    expect(state.settings.historyLimit).toBe(DEFAULT_SETTINGS.historyLimit)
  })

  it('should manage API configs', () => {
    const store = useAppStore.getState()
    const config: ApiConfig = {
      id: 'test-config-1',
      provider: 'openai',
      apiKey: 'sk-test-key',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      label: 'Test OpenAI',
      isValid: true,
      lastValidatedAt: Date.now(),
    }

    store.addApiConfig(config)
    expect(useAppStore.getState().apiConfigs).toHaveLength(1)
    expect(useAppStore.getState().apiConfigs[0].label).toBe('Test OpenAI')

    // Set as active
    store.setActiveApiConfig(config.id)
    expect(useAppStore.getState().settings.activeApiConfigId).toBe(config.id)

    // Get active
    const active = useAppStore.getState().getActiveApiConfig()
    expect(active?.id).toBe(config.id)

    // Delete
    store.deleteApiConfig(config.id)
    expect(useAppStore.getState().apiConfigs).toHaveLength(0)
    expect(useAppStore.getState().settings.activeApiConfigId).toBe('')
  })

  it('should manage history records', () => {
    const store = useAppStore.getState()
    // Clear first to avoid interference
    store.clearHistory()

    const summary1 = createMockSummary({ id: 'h-1', url: 'https://example.com/1', title: 'Article 1' })
    const summary2 = createMockSummary({ id: 'h-2', url: 'https://example.com/2', title: 'Article 2' })

    store.addToHistory(summary1)
    store.addToHistory(summary2)

    expect(useAppStore.getState().history).toHaveLength(2)

    // Get recent
    const recent = useAppStore.getState().getRecentHistory(1)
    expect(recent).toHaveLength(1)
  })

  it('should deduplicate by URL', () => {
    const store = useAppStore.getState()

    const summary1 = createMockSummary({ url: 'https://example.com/same', title: 'Old Title', createdAt: 1000 })
    store.addToHistory(summary1)

    const summary2 = createMockSummary({ url: 'https://example.com/same', title: 'New Title', createdAt: 2000 })
    store.addToHistory(summary2)

    expect(useAppStore.getState().history).toHaveLength(1)
    expect(useAppStore.getState().history[0].title).toBe('New Title')
  })

  it('should search history', () => {
    const store = useAppStore.getState()

    store.addToHistory(createMockSummary({ id: 's-1', url: 'https://dev.to/js', title: 'JavaScript Tips', domain: 'dev.to' }))
    store.addToHistory(createMockSummary({ id: 's-2', url: 'https://python.org/guide', title: 'Python Guide', domain: 'python.org' }))
    store.addToHistory(createMockSummary({ id: 's-3', url: 'https://doc.rust-lang.org/book', title: 'Rust Book', domain: 'doc.rust-lang.org' }))

    store.setSearchQuery('python')
    const results = useAppStore.getState().getFilteredHistory()
    expect(results.length).toBe(1)
    expect(results[0].title).toBe('Python Guide')

    // Clear search
    store.setSearchQuery('')
    const allResults = useAppStore.getState().getFilteredHistory()
    expect(allResults.length).toBe(3)
  })

  it('should delete history by IDs', () => {
    const store = useAppStore.getState()

    const s1 = createMockSummary({ id: 'id-1', url: 'https://a.com' })
    const s2 = createMockSummary({ id: 'id-2', url: 'https://b.com' })
    const s3 = createMockSummary({ id: 'id-3', url: 'https://c.com' })

    store.addToHistory(s1)
    store.addToHistory(s2)
    store.addToHistory(s3)

    store.deleteFromHistory(['id-1', 'id-3'])
    expect(useAppStore.getState().history).toHaveLength(1)
    expect(useAppStore.getState().history[0].id).toBe('id-2')
  })

  it('should clear all history', () => {
    const store = useAppStore.getState()

    store.addToHistory(createMockSummary({ id: 'c-1', url: 'https://x.com' }))
    store.addToHistory(createMockSummary({ id: 'c-2', url: 'https://y.com' }))
    expect(useAppStore.getState().history.length).toBeGreaterThan(0)

    store.clearHistory()
    expect(useAppStore.getState().history).toHaveLength(0)
  })

  it('should manage generation state', () => {
    const store = useAppStore.getState()

    expect(store.status).toBe('idle')
    expect(store.currentSummary).toBe('')

    store.setStatus('generating')
    expect(useAppStore.getState().status).toBe('generating')

    store.appendToken('Hello ')
    store.appendToken('World')
    expect(useAppStore.getState().currentSummary).toBe('Hello World')

    store.reset()
    expect(useAppStore.getState().status).toBe('idle')
    expect(useAppStore.getState().currentSummary).toBe('')
  })

  it('should handle generation error', () => {
    const store = useAppStore.getState()

    store.setError({ type: 'invalid_api_key', message: 'API Key 无效' })
    expect(useAppStore.getState().status).toBe('error')
    expect(useAppStore.getState().error?.type).toBe('invalid_api_key')

    store.setError(null)
    expect(useAppStore.getState().status).toBe('idle')
  })

  it('should update settings partially', () => {
    const store = useAppStore.getState()

    store.setSettings({ defaultMode: 'detailed', temperature: 0.7 })
    const settings = useAppStore.getState().settings
    expect(settings.defaultMode).toBe('detailed')
    expect(settings.temperature).toBe(0.7)
    // Other settings unchanged
    expect(settings.defaultLanguage).toBe(DEFAULT_SETTINGS.defaultLanguage)
  })
})

describe('Chrome Storage Integration', () => {
  it('should persist and load data through storage', async () => {
    // Save data
    await chrome.storage.local.set({
      summai_data: {
        settings: { ...DEFAULT_SETTINGS, defaultMode: 'brief' },
        apiConfigs: [],
        history: [],
        extensionVersion: '1.0.0',
      },
    })

    // Load data
    const result = await chrome.storage.local.get('summai_data')
    const data = result['summai_data'] as { settings: { defaultMode: string } }
    expect(data.settings.defaultMode).toBe('brief')
  })

  it('should clear all data', async () => {
    await chrome.storage.local.set({ summai_data: { test: true } })
    await chrome.storage.local.remove('summai_data')
    const result = await chrome.storage.local.get('summai_data')
    expect(result['summai_data']).toBeUndefined()
  })
})
