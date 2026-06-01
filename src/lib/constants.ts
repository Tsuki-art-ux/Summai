import type { UserSettings, SummaryMode } from '@/types'

// ---------- 模型 Token 限制 ----------

export const MODEL_LIMITS = {
  'gpt-4o-mini': { context: 128_000, maxOutput: 16_384, cost: { input: 0.15, output: 0.60 } },
  'gpt-4o': { context: 128_000, maxOutput: 16_384, cost: { input: 2.50, output: 10.00 } },
  'gpt-4.1': { context: 1_000_000, maxOutput: 32_768, cost: { input: 2.00, output: 8.00 } },
  'gpt-4.1-mini': { context: 1_000_000, maxOutput: 32_768, cost: { input: 0.40, output: 1.60 } },
  'gpt-4.1-nano': { context: 1_000_000, maxOutput: 32_768, cost: { input: 0.10, output: 0.40 } },
  'claude-sonnet-4-6-20250627': { context: 200_000, maxOutput: 16_384, cost: { input: 3.00, output: 15.00 } },
  'claude-haiku-4-5-20251001': { context: 200_000, maxOutput: 8_192, cost: { input: 0.80, output: 4.00 } },
  'claude-opus-4-8-20250612': { context: 200_000, maxOutput: 16_384, cost: { input: 15.00, output: 75.00 } },
} as const

export type ModelId = keyof typeof MODEL_LIMITS

// ---------- 分片阈值 ----------

export const CHUNK_THRESHOLD_RATIO = 0.8 // 上下文的 80% 触发分片
export const CHUNK_SIZE_RATIO = 0.6 // 每片使用上下文的 60%

// ---------- Token 估算 ----------

export const CHARS_PER_TOKEN_EN = 4
export const CHARS_PER_TOKEN_ZH = 2

// ---------- 默认设置 ----------

export const DEFAULT_SETTINGS: UserSettings = {
  activeApiConfigId: '',
  defaultMode: 'bullet' as SummaryMode,
  defaultLanguage: 'auto',
  historyLimit: 100,
  maxTokens: 4096,
  temperature: 0.3,
  customPrompt: null,
  onboardingCompleted: false,
}

// ---------- OpenAI 模型列表 ----------

export const OPENAI_MODELS: string[] = [
  'gpt-4.1-mini',
  'gpt-4.1-nano',
  'gpt-4.1',
  'gpt-4o-mini',
  'gpt-4o',
]

// ---------- Claude 模型列表 ----------

export const CLAUDE_MODELS: string[] = [
  'claude-haiku-4-5-20251001',
  'claude-sonnet-4-6-20250627',
  'claude-opus-4-8-20250612',
]

// ---------- 默认 Base URL ----------

export const DEFAULT_BASE_URLS: Record<string, string> = {
  openai: 'https://api.openai.com/v1',
  claude: 'https://api.anthropic.com',
}

// ---------- 页面检测规则 ----------

export const PAGE_TYPE_RULES: Array<{
  pattern: RegExp
  type: string
  label: string
}> = [
  { pattern: /youtube\.com\/watch/, type: 'youtube', label: 'YouTube 视频' },
  { pattern: /youtu\.be\//, type: 'youtube', label: 'YouTube 视频' },
  { pattern: /youtube\.com\/shorts\//, type: 'youtube', label: 'YouTube Shorts' },
  { pattern: /arxiv\.org/, type: 'paper', label: 'arXiv 论文' },
  { pattern: /github\.com\/.*\/(?:blob|tree)\//, type: 'github', label: 'GitHub' },
  { pattern: /medium\.com/, type: 'blog', label: 'Medium 博客' },
  { pattern: /dev\.to/, type: 'blog', label: 'DEV 博客' },
  { pattern: /hackernoon\.com/, type: 'blog', label: 'HackerNoon' },
  { pattern: /substack\.com/, type: 'newsletter', label: 'Substack' },
  { pattern: /zhihu\.com/, type: 'qa', label: '知乎' },
  { pattern: /stackoverflow\.com/, type: 'qa', label: 'Stack Overflow' },
]

// ---------- 提取质量阈值 ----------

export const QUALITY_THRESHOLDS = {
  good: 80,
  acceptable: 50,
  minimum: 20,
}

// ---------- 内容最短字数 ----------

export const MIN_CONTENT_LENGTH = 50

// ---------- 历史限制 ----------

export const HISTORY_LIMITS = {
  min: 20,
  max: 500,
  default: 100,
}

// ---------- 重试配置 ----------

export const RETRY_CONFIG = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
}

// ---------- 错误消息 (中文) ----------

export const ERROR_MESSAGES: Record<string, string> = {
  no_api_key: '请先配置 AI API Key',
  invalid_api_key: 'API Key 无效或已过期，请检查后重新配置',
  api_rate_limit: 'API 调用频率超限，请稍后重试',
  api_quota_exceeded: 'API 账户余额不足，请充值或更换 Key',
  api_network_error: '网络连接失败，请检查网络设置',
  extraction_failed: '无法提取页面内容，请刷新页面重试',
  content_too_short: '页面内容过短，无需生成摘要',
  unsupported_page: '当前页面不支持自动摘要',
  youtube_no_subtitles: '该视频没有可用字幕',
  token_limit_exceeded: '内容过长，正在分片处理...',
  unknown: '发生未知错误，请重试',
}

// ---------- 加密密钥 (用于简单混淆) ----------

export const OBFUSCATION_KEY = 'Summai2026ObfuscationKey'

// ---------- 摘要模式标签 ----------

export const MODE_LABELS: Record<string, { label: string; description: string }> = {
  brief: { label: '简要', description: '一段话概括' },
  bullet: { label: '要点', description: '3-5 条要点' },
  detailed: { label: '详细', description: '按章节分段' },
}
