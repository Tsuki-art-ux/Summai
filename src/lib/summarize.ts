import type { ApiConfig, ApiProvider, ExtractedContent, SummaryResult, SummaryError, StreamCallbacks } from '@/types'
import { MODEL_LIMITS, type ModelId } from './constants'
import { getPromptForContent } from './prompts'
import { estimateTokens, needsChunking, splitIntoChunks, mergeChunkSummaries, getMergePrompt } from './chunking'

/**
 * 验证 API Key 有效性
 */
export async function validateApiKey(config: ApiConfig): Promise<{ isValid: boolean; error?: string }> {
  try {
    if (config.provider === 'openai') {
      return validateOpenAIKey(config)
    } else {
      return validateClaudeKey(config)
    }
  } catch (err) {
    return { isValid: false, error: err instanceof Error ? err.message : '验证失败' }
  }
}

async function validateOpenAIKey(config: ApiConfig): Promise<{ isValid: boolean; error?: string }> {
  const response = await fetch(`${config.baseUrl}/models`, {
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
    },
  })

  if (response.ok) return { isValid: true }
  if (response.status === 401) return { isValid: false, error: 'API Key 无效' }
  if (response.status === 429) return { isValid: false, error: '请求频率超限' }
  return { isValid: false, error: `HTTP ${response.status}` }
}

async function validateClaudeKey(config: ApiConfig): Promise<{ isValid: boolean; error?: string }> {
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hi' }],
    }),
  })

  if (response.ok || response.status === 200) return { isValid: true }
  if (response.status === 401) return { isValid: false, error: 'API Key 无效' }
  if (response.status === 429) return { isValid: false, error: '请求频率超限' }
  return { isValid: false, error: `HTTP ${response.status}` }
}

/**
 * 流式生成摘要（主入口）
 */
export function streamSummary(
  content: ExtractedContent,
  mode: string,
  language: string,
  config: ApiConfig,
  callbacks: StreamCallbacks
): AbortController {
  const controller = new AbortController()

  const execute = async () => {
    try {
      // 检查是否需要分片
      if (needsChunking(content.text, config.model)) {
        await handleChunkedSummary(content, mode, language, config, controller, callbacks)
      } else {
        await handleSingleSummary(content, mode, language, config, controller, callbacks)
      }
    } catch (err) {
      if (controller.signal.aborted) return
      callbacks.onError(mapError(err))
    }
  }

  execute()
  return controller
}

/**
 * 单次摘要生成
 */
async function handleSingleSummary(
  content: ExtractedContent,
  mode: string,
  language: string,
  config: ApiConfig,
  controller: AbortController,
  callbacks: StreamCallbacks
): Promise<void> {
  const prompt = getPromptForContent(content, mode as never, language)
  const inputTokens = estimateTokens(prompt)

  let fullText = ''
  let outputTokens = 0

  if (config.provider === 'openai') {
    const result = await streamOpenAI(config, prompt, controller.signal, (token) => {
      fullText += token
      outputTokens = estimateTokens(fullText)
      callbacks.onToken(token)
    })
    fullText = result
  } else {
    const result = await streamClaude(config, prompt, controller.signal, (token) => {
      fullText += token
      outputTokens = estimateTokens(fullText)
      callbacks.onToken(token)
    })
    fullText = result
  }

  const modelInfo = MODEL_LIMITS[config.model as ModelId]
  const result: SummaryResult = {
    id: crypto.randomUUID(),
    title: content.title,
    url: content.url,
    domain: content.domain,
    summary: fullText,
    mode: mode as SummaryResult['mode'],
    model: config.model,
    provider: config.provider,
    originalWordCount: content.wordCount,
    tokenUsage: {
      input: inputTokens,
      output: outputTokens,
      estimatedCost: modelInfo
        ? ((inputTokens * modelInfo.cost.input) + (outputTokens * modelInfo.cost.output)) / 1_000_000
        : 0,
    },
    quality: content.quality,
    createdAt: Date.now(),
  }

  callbacks.onComplete(result)
}

/**
 * 分片摘要生成
 */
async function handleChunkedSummary(
  content: ExtractedContent,
  mode: string,
  language: string,
  config: ApiConfig,
  controller: AbortController,
  callbacks: StreamCallbacks
): Promise<void> {
  const chunks = splitIntoChunks(content.text, config.model)
  const summaries: string[] = []

  for (let i = 0; i < chunks.length; i++) {
    if (controller.signal.aborted) return

    callbacks.onToken(`\n[正在处理第 ${i + 1}/${chunks.length} 部分...]\n\n`)

    const chunkContent: ExtractedContent = {
      ...content,
      text: chunks[i],
    }

    const prompt = getPromptForContent(chunkContent, mode as never, language)

    let summary = ''
    if (config.provider === 'openai') {
      summary = await streamOpenAI(config, prompt, controller.signal, (token) => {
        callbacks.onToken(token)
      })
    } else {
      summary = await streamClaude(config, prompt, controller.signal, (token) => {
        callbacks.onToken(token)
      })
    }

    summaries.push(summary)
  }

  // 合并摘要
  if (summaries.length > 1) {
    callbacks.onToken('\n\n---\n\n**正在合并各部分摘要...**\n\n')
    const merged = mergeChunkSummaries(summaries)
    const mergePromptText = getMergePrompt(merged, language)

    let finalSummary = ''
    if (config.provider === 'openai') {
      finalSummary = await streamOpenAI(config, mergePromptText, controller.signal, (token) => {
        callbacks.onToken(token)
      })
    } else {
      finalSummary = await streamClaude(config, mergePromptText, controller.signal, (token) => {
        callbacks.onToken(token)
      })
    }
    summaries.push(finalSummary)
  }

  // 使用最终结果
  const finalResult = summaries[summaries.length - 1]
  const inputTokens = estimateTokens(content.text)
  const outputTokens = estimateTokens(finalResult)
  const modelInfo = MODEL_LIMITS[config.model as ModelId]

  const result: SummaryResult = {
    id: crypto.randomUUID(),
    title: content.title,
    url: content.url,
    domain: content.domain,
    summary: finalResult,
    mode: mode as SummaryResult['mode'],
    model: config.model,
    provider: config.provider,
    originalWordCount: content.wordCount,
    tokenUsage: {
      input: inputTokens,
      output: outputTokens,
      estimatedCost: modelInfo
        ? ((inputTokens * modelInfo.cost.input) + (outputTokens * modelInfo.cost.output)) / 1_000_000
        : 0,
    },
    quality: content.quality,
    createdAt: Date.now(),
  }

  callbacks.onComplete(result)
}

// ---------- OpenAI 流式调用 ----------

async function streamOpenAI(
  config: ApiConfig,
  prompt: string,
  signal: AbortSignal,
  onToken: (token: string) => void
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: '你是一个专业的内容摘要助手。' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 4096,
      temperature: 0.3,
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    throw mapHttpError(response.status, await response.text())
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('无法读取响应流')

  const decoder = new TextDecoder()
  let fullText = ''
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed === 'data: [DONE]') continue
      if (!trimmed.startsWith('data: ')) continue

      try {
        const json = JSON.parse(trimmed.slice(6))
        const token = json.choices?.[0]?.delta?.content ?? ''
        if (token) {
          fullText += token
          onToken(token)
        }
      } catch {
        // 忽略解析错误
      }
    }
  }

  return fullText
}

// ---------- Claude 流式调用 ----------

async function streamClaude(
  config: ApiConfig,
  prompt: string,
  signal: AbortSignal,
  onToken: (token: string) => void
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 4096,
      messages: [
        { role: 'user', content: prompt },
      ],
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    throw mapHttpError(response.status, await response.text())
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('无法读取响应流')

  const decoder = new TextDecoder()
  let fullText = ''
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data: ')) continue

      try {
        const json = JSON.parse(trimmed.slice(6))
        if (json.type === 'content_block_delta') {
          const token = json.delta?.text ?? ''
          if (token) {
            fullText += token
            onToken(token)
          }
        }
      } catch {
        // 忽略解析错误
      }
    }
  }

  return fullText
}

// ---------- 错误映射 ----------

function mapHttpError(status: number, body: string): Error & { summaryType?: string } {
  const err = new Error(`HTTP ${status}`) as Error & { summaryType?: string }

  switch (status) {
    case 401:
      err.summaryType = 'invalid_api_key'
      err.message = 'API Key 无效或已过期'
      break
    case 429:
      err.summaryType = 'api_rate_limit'
      err.message = 'API 调用频率超限'
      break
    case 402:
      err.summaryType = 'api_quota_exceeded'
      err.message = 'API 账户余额不足'
      break
    default:
      err.summaryType = 'api_network_error'
      err.message = `网络请求失败: HTTP ${status}`
  }

  return err
}

function mapError(err: unknown): SummaryError {
  if (err instanceof Error) {
    const typed = err as Error & { summaryType?: string }
    switch (typed.summaryType) {
      case 'invalid_api_key':
        return { type: 'invalid_api_key', message: err.message }
      case 'api_rate_limit':
        return { type: 'api_rate_limit', message: err.message }
      case 'api_quota_exceeded':
        return { type: 'api_quota_exceeded', message: err.message }
      case 'api_network_error':
        return { type: 'api_network_error', message: err.message }
      default:
        return { type: 'unknown', message: err.message }
    }
  }

  return { type: 'unknown', message: String(err) }
}
