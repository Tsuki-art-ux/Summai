import type {
  ToBackgroundMessage,
  FromBackgroundMessage,
  ToContentMessage,
  ExtractedContent,
  SummaryResult,
  SummaryError,
  ApiConfig,
} from '@/types'
import { streamSummary, validateApiKey } from '@/lib/summarize'
import { initializeStorage, loadStorage, saveStorage } from '@/lib/storage'
import { initializeStore, persistStore, useAppStore } from '@/store'
import { ERROR_MESSAGES } from '@/lib/constants'

// ---------- 初始化 ----------

export {}

// 首次安装
chrome.runtime.onInstalled.addListener(async (details) => {
  await initializeStorage()
  await initializeStore()

  if (details.reason === 'install') {
    // 首次安装，设置 Side Panel
    chrome.sidePanel?.setOptions?.({
      path: 'sidepanel.html',
      enabled: true,
    })
  }
})

// 启动时初始化
chrome.runtime.onStartup.addListener(async () => {
  await initializeStore()
})

// 监听 store 变化并持久化
// 注意：Background 和 Popup 是不同上下文，通过消息通信

// ---------- 消息路由 ----------

let currentAbortController: AbortController | null = null

chrome.runtime.onMessage.addListener(
  (
    message: ToBackgroundMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: FromBackgroundMessage) => void
  ) => {
    handleMessage(message, sender, sendResponse)
    return true // 保持消息通道开放（异步响应）
  }
)

async function handleMessage(
  message: ToBackgroundMessage,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  try {
    switch (message.type) {
      case 'GENERATE_SUMMARY':
        await handleGenerateSummary(message.content, message.mode, sendResponse)
        break

      case 'CANCEL_GENERATION':
        handleCancelGeneration(sendResponse)
        break

      case 'VALIDATE_API_KEY':
        await handleValidateApiKey(message.config, sendResponse)
        break

      case 'GET_SETTINGS':
        await handleGetSettings(sendResponse)
        break

      case 'UPDATE_SETTINGS':
        await handleUpdateSettings(message.settings, sendResponse)
        break

      case 'UPDATE_API_CONFIG':
        await handleUpdateApiConfigs(message.configs, sendResponse)
        break

      case 'GET_HISTORY':
        await handleGetHistory(message.query, message.limit, sendResponse)
        break

      case 'DELETE_HISTORY':
        await handleDeleteHistory(message.ids, sendResponse)
        break

      case 'CLEAR_HISTORY':
        await handleClearHistory(sendResponse)
        break

      case 'OPEN_SIDE_PANEL':
        await handleOpenSidePanel(message.tabId, sendResponse)
        break

      case 'ONBOARDING_COMPLETED':
        await handleOnboardingCompleted(sendResponse)
        break

      default:
        break
    }
  } catch (err) {
    sendResponse({
      type: 'SUMMARY_ERROR',
      error: { type: 'unknown', message: err instanceof Error ? err.message : '未知错误' },
    })
  }
}

// ---------- 处理函数 ----------

async function handleGenerateSummary(
  content: ExtractedContent,
  mode: string,
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  // 获取 API 配置
  const store = useAppStore.getState()
  const config = store.getActiveApiConfig()

  if (!config) {
    sendResponse({
      type: 'SUMMARY_ERROR',
      error: { type: 'no_api_key', message: ERROR_MESSAGES.no_api_key },
    })
    return
  }

  // 取消之前的请求
  if (currentAbortController) {
    currentAbortController.abort()
  }

  currentAbortController = new AbortController()

  streamSummary(
    content,
    mode,
    store.settings.defaultLanguage,
    config,
    {
      onToken: (token) => {
        // 广播流式 token 到所有监听者
        broadcastMessage({ type: 'SUMMARY_STREAM_TOKEN', token })
      },
      onComplete: (result) => {
        currentAbortController = null
        // 保存到历史
        store.addToHistory(result)
        persistStore()
        sendResponse({ type: 'SUMMARY_COMPLETE', result })
      },
      onError: (error) => {
        currentAbortController = null
        sendResponse({ type: 'SUMMARY_ERROR', error })
      },
    }
  )
}

function handleCancelGeneration(
  sendResponse: (response: FromBackgroundMessage) => void
): void {
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
  sendResponse({ type: 'GENERATION_CANCELLED' })
}

async function handleValidateApiKey(
  config: ApiConfig,
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const result = await validateApiKey(config)
  sendResponse({
    type: 'VALIDATE_API_KEY_RESULT',
    isValid: result.isValid,
    error: result.error,
  })
}

async function handleGetSettings(
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  sendResponse({
    type: 'SETTINGS_RESULT',
    settings: store.settings,
    apiConfigs: store.apiConfigs,
  })
}

async function handleUpdateSettings(
  settings: Partial<import('@/types').UserSettings>,
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  store.setSettings(settings)
  await persistStore()

  sendResponse({
    type: 'SETTINGS_RESULT',
    settings: store.settings,
    apiConfigs: store.apiConfigs,
  })
}

async function handleUpdateApiConfigs(
  configs: ApiConfig[],
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  store.setApiConfigs(configs)
  await persistStore()

  sendResponse({
    type: 'SETTINGS_RESULT',
    settings: store.settings,
    apiConfigs: store.apiConfigs,
  })
}

async function handleGetHistory(
  query: string | undefined,
  limit: number | undefined,
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  let results = store.history

  if (query?.trim()) {
    const q = query.toLowerCase()
    results = results.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q)
    )
  }

  results.sort((a, b) => b.createdAt - a.createdAt)
  if (limit && limit > 0) {
    results = results.slice(0, limit)
  }

  sendResponse({ type: 'HISTORY_RESULT', history: results })
}

async function handleDeleteHistory(
  ids: string[],
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  store.deleteFromHistory(ids)
  await persistStore()
  sendResponse({ type: 'HISTORY_RESULT', history: store.history })
}

async function handleClearHistory(
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  store.clearHistory()
  await persistStore()
  sendResponse({ type: 'HISTORY_RESULT', history: [] })
}

async function handleOpenSidePanel(
  tabId: number,
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  try {
    await chrome.sidePanel?.open?.({ tabId })
  } catch {
    // Side Panel API 可能不可用
  }
  sendResponse({ type: 'GENERATION_CANCELLED' })
}

async function handleOnboardingCompleted(
  sendResponse: (response: FromBackgroundMessage) => void
): Promise<void> {
  const store = useAppStore.getState()
  store.setSettings({ onboardingCompleted: true })
  await persistStore()
  sendResponse({
    type: 'SETTINGS_RESULT',
    settings: store.settings,
    apiConfigs: store.apiConfigs,
  })
}

// ---------- 快捷键 ----------

chrome.commands?.onCommand?.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) return

  switch (command) {
    case 'generate-summary':
      // 先提取内容，再生成摘要
      await triggerSummaryForTab(tab)
      break
    case 'open-history':
      // 打开 Popup 并显示历史
      chrome.action?.openPopup?.()
      break
  }
})

async function triggerSummaryForTab(tab: chrome.tabs.Tab): Promise<void> {
  if (!tab.id) return

  try {
    // 提取内容
    const content = await extractContentFromTab(tab.id)
    if (!content) return

    // 生成摘要
    const store = useAppStore.getState()
    const config = store.getActiveApiConfig()
    if (!config) return

    broadcastMessage({
      type: 'SUMMARY_STREAM_TOKEN',
      token: '\n📝 开始生成摘要...\n\n',
    })

    streamSummary(
      content,
      store.settings.defaultMode,
      store.settings.defaultLanguage,
      config,
      {
        onToken: (token) => broadcastMessage({ type: 'SUMMARY_STREAM_TOKEN', token }),
        onComplete: (result) => {
          store.addToHistory(result)
          persistStore()
          broadcastMessage({ type: 'SUMMARY_COMPLETE', result })
        },
        onError: (error) => broadcastMessage({ type: 'SUMMARY_ERROR', error }),
      }
    )
  } catch {
    // 页面不可达或已关闭
  }
}

// ---------- 内容提取 ----------

async function extractContentFromTab(tabId: number): Promise<ExtractedContent | null> {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        // 在页面上下文中执行内容提取
        const title =
          document.querySelector('h1')?.textContent ??
          document.title ??
          ''

        let container = document.querySelector('article') ??
          document.querySelector('main') ??
          document.querySelector('[role="main"]')

        if (!container) {
          // 启发式查找
          const divs = document.querySelectorAll('div')
          let maxLen = 0
          divs.forEach((div) => {
            if (!div.closest('nav, footer, aside, header')) {
              const len = (div.textContent ?? '').length
              if (len > maxLen) {
                maxLen = len
                container = div
              }
            }
          })
          container = container ?? document.body
        }

        const text = (container?.textContent ?? '')
          .replace(/\t/g, ' ')
          .replace(/ {2,}/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim()

        return {
          title: title.trim(),
          text,
          url: location.href,
          hasArticle: !!document.querySelector('article'),
          hasMain: !!document.querySelector('main, [role="main"]'),
        }
      },
    })

    if (!results?.[0]?.result) return null

    const data = results[0].result as {
      title: string
      text: string
      url: string
      hasArticle: boolean
      hasMain: boolean
    }

    const domain = (() => {
      try { return new URL(data.url).hostname.replace(/^www\./, '') }
      catch { return data.url }
    })()

    // 检测页面类型
    let pageType = 'article' as const
    if (/youtube\.com\/watch|youtu\.be\//.test(data.url)) pageType = 'youtube'
    else if (/arxiv\.org/.test(data.url)) pageType = 'paper'
    else if (/github\.com/.test(data.url)) pageType = 'github'

    // 质量评分
    let score = 50
    if (data.hasArticle) score += 15
    if (data.hasMain) score += 10
    if (data.title) score += 10
    if (data.text.length > 2000) score += 10
    score = Math.max(0, Math.min(100, score))

    const chineseChars = (data.text.match(/[一-鿿]/g) || []).length
    const englishWords = data.text.replace(/[一-鿿]/g, ' ').split(/\s+/).filter(w => w.length > 0).length
    const wordCount = chineseChars + englishWords

    return {
      title: data.title,
      text: data.text,
      url: data.url,
      domain,
      wordCount,
      charCount: data.text.length,
      type: pageType,
      quality: {
        score,
        reason: data.hasArticle ? '包含语义标签' : '启发式提取',
        confidence: score >= 80 ? 'high' : score >= 50 ? 'medium' : 'low',
      },
      extractedAt: Date.now(),
    }
  } catch {
    return null
  }
}

// ---------- 广播消息 ----------

function broadcastMessage(message: FromBackgroundMessage): void {
  chrome.runtime.sendMessage(message).catch(() => {
    // 没有 listener 时忽略错误
  })
}
