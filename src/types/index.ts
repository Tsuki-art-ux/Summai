// Summai — 共享类型定义

// ---------- 页面类型 ----------

export type PageType =
  | 'article'
  | 'youtube'
  | 'paper'
  | 'github'
  | 'blog'
  | 'qa'
  | 'newsletter'
  | 'other'

// ---------- 摘要模式 ----------

export type SummaryMode = 'brief' | 'bullet' | 'detailed'

// ---------- API 提供商 ----------

export type ApiProvider = 'openai' | 'claude'

// ---------- 提取质量 ----------

export interface ExtractionQuality {
  score: number // 0-100
  reason: string
  confidence: 'high' | 'medium' | 'low'
}

// ---------- YouTube 字幕分段 ----------

export interface SubtitleCue {
  startTime: number // 秒
  endTime: number
  text: string
}

// ---------- 提取内容 ----------

export interface ExtractedContent {
  title: string
  text: string
  url: string
  domain: string
  wordCount: number
  charCount: number
  type: PageType
  quality: ExtractionQuality
  metadata?: {
    author?: string
    publishDate?: string
    readingTime?: number // 分钟
    duration?: string // YouTube 视频时长
    subtitles?: SubtitleCue[]
    channelName?: string
    tags?: string[]
    codeBlockCount?: number
    imageCount?: number
    hasLatex?: boolean
    referenceCount?: number
  }
  extractedAt: number
}

// ---------- 摘要结果 ----------

export interface SummaryResult {
  id: string
  title: string
  url: string
  domain: string
  summary: string // Markdown
  mode: SummaryMode
  model: string
  provider: ApiProvider
  originalWordCount: number
  tokenUsage: {
    input: number
    output: number
    estimatedCost: number
  }
  quality: ExtractionQuality
  createdAt: number
}

// ---------- API 配置 ----------

export interface ApiConfig {
  id: string
  provider: ApiProvider
  apiKey: string // 加密存储
  baseUrl: string
  model: string
  label: string
  isValid: boolean
  lastValidatedAt: number | null
}

// ---------- 用户设置 ----------

export interface UserSettings {
  activeApiConfigId: string
  defaultMode: SummaryMode
  defaultLanguage: 'auto' | 'zh' | 'en' | 'ja' | 'ko'
  historyLimit: number // 20-500
  maxTokens: number
  temperature: number
  customPrompt: string | null
  onboardingCompleted: boolean
}

// ---------- 完整存储结构 ----------

export interface StorageSchema {
  apiConfigs: ApiConfig[]
  settings: UserSettings
  history: SummaryResult[]
  extensionVersion: string
}

// ---------- 错误类型 ----------

export type SummaryError =
  | { type: 'no_api_key'; message: string }
  | { type: 'invalid_api_key'; message: string }
  | { type: 'api_rate_limit'; message: string; retryAfter?: number }
  | { type: 'api_quota_exceeded'; message: string }
  | { type: 'api_network_error'; message: string }
  | { type: 'extraction_failed'; message: string; quality: number }
  | { type: 'content_too_short'; message: string; wordCount: number }
  | { type: 'unsupported_page'; message: string }
  | { type: 'youtube_no_subtitles'; message: string }
  | { type: 'token_limit_exceeded'; message: string; tokenCount: number }
  | { type: 'unknown'; message: string }

// ---------- 流式回调 ----------

export interface StreamCallbacks {
  onToken: (token: string) => void
  onComplete: (result: SummaryResult) => void
  onError: (error: SummaryError) => void
}

// ---------- 消息类型 ----------

// Background → Content Script
export type ToContentMessage =
  | { type: 'EXTRACT_CONTENT' }

// Content Script → Background
export type FromContentMessage =
  | { type: 'EXTRACT_CONTENT_RESULT'; data: ExtractedContent }
  | { type: 'EXTRACT_CONTENT_ERROR'; error: SummaryError }

// UI → Background
export type ToBackgroundMessage =
  | { type: 'GENERATE_SUMMARY'; content: ExtractedContent; mode: SummaryMode }
  | { type: 'CANCEL_GENERATION' }
  | { type: 'VALIDATE_API_KEY'; config: ApiConfig }
  | { type: 'GET_SETTINGS' }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<UserSettings> }
  | { type: 'UPDATE_API_CONFIG'; configs: ApiConfig[] }
  | { type: 'GET_HISTORY'; query?: string; limit?: number }
  | { type: 'DELETE_HISTORY'; ids: string[] }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'OPEN_SIDE_PANEL'; tabId: number }
  | { type: 'ONBOARDING_COMPLETED' }

// Background → UI (流式)
export type FromBackgroundMessage =
  | { type: 'EXTRACT_CONTENT_RESULT'; data: ExtractedContent }
  | { type: 'EXTRACT_CONTENT_ERROR'; error: SummaryError }
  | { type: 'SUMMARY_STREAM_TOKEN'; token: string }
  | { type: 'SUMMARY_COMPLETE'; result: SummaryResult }
  | { type: 'SUMMARY_ERROR'; error: SummaryError }
  | { type: 'VALIDATE_API_KEY_RESULT'; isValid: boolean; error?: string }
  | { type: 'SETTINGS_RESULT'; settings: UserSettings; apiConfigs: ApiConfig[] }
  | { type: 'HISTORY_RESULT'; history: SummaryResult[] }
  | { type: 'GENERATION_CANCELLED' }

// ---------- 生成状态 ----------

export type GenerationStatus =
  | 'idle'
  | 'extracting'
  | 'generating'
  | 'success'
  | 'error'

// ---------- 导出格式 ----------

export type ExportFormat = 'markdown' | 'json' | 'csv'

// ---------- 工具类型 ----------

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: SummaryError }
