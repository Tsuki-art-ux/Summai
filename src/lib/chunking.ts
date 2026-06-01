import { MODEL_LIMITS, CHUNK_THRESHOLD_RATIO, CHUNK_SIZE_RATIO, CHARS_PER_TOKEN_EN, CHARS_PER_TOKEN_ZH } from './constants'
import type { ModelId } from './constants'

/**
 * 估算文本的 token 数量
 * 简易估算：英文 ~4 字符/token，中文 ~2 字符/token
 */
export function estimateTokens(text: string): number {
  const chineseChars = (text.match(/[一-鿿぀-ゟ]/g) || []).length
  const otherChars = text.length - chineseChars

  const chineseTokens = Math.ceil(chineseChars / CHARS_PER_TOKEN_ZH)
  const otherTokens = Math.ceil(otherChars / CHARS_PER_TOKEN_EN)

  return chineseTokens + otherTokens
}

/**
 * 判断文本是否需要分片
 */
export function needsChunking(text: string, modelId: string): boolean {
  const model = MODEL_LIMITS[modelId as ModelId]
  if (!model) return true

  const tokenCount = estimateTokens(text)
  const threshold = Math.floor(model.context * CHUNK_THRESHOLD_RATIO)

  return tokenCount > threshold
}

/**
 * 将长文本按段落边界分片
 */
export function splitIntoChunks(text: string, modelId: string): string[] {
  const model = MODEL_LIMITS[modelId as ModelId]
  if (!model) return [text]

  const maxTokensPerChunk = Math.floor(model.context * CHUNK_SIZE_RATIO)

  // 按段落分割
  const paragraphs = text.split(/\n\n+/)
  const chunks: string[] = []
  let currentChunk = ''

  for (const paragraph of paragraphs) {
    const paragraphTokens = estimateTokens(paragraph)
    const currentTokens = estimateTokens(currentChunk)

    // 单个段落就超限 → 按句子再分
    if (paragraphTokens > maxTokensPerChunk) {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim())
        currentChunk = ''
      }
      const sentenceChunks = splitBySentences(paragraph, maxTokensPerChunk)
      chunks.push(...sentenceChunks)
      continue
    }

    if (currentTokens + paragraphTokens > maxTokensPerChunk) {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim())
      }
      currentChunk = paragraph + '\n\n'
    } else {
      currentChunk += paragraph + '\n\n'
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim())
  }

  return chunks.length > 0 ? chunks : [text]
}

/**
 * 按句子分割超长段落
 */
function splitBySentences(text: string, maxTokens: number): string[] {
  const sentences = text.split(/(?<=[。！？.!?\n])/)
  const chunks: string[] = []
  let current = ''

  for (const sentence of sentences) {
    if (estimateTokens(current + sentence) > maxTokens) {
      if (current.trim()) chunks.push(current.trim())
      current = sentence
    } else {
      current += sentence
    }
  }

  if (current.trim()) chunks.push(current.trim())
  return chunks
}

/**
 * 合并分片摘要为最终摘要
 */
export function mergeChunkSummaries(summaries: string[]): string {
  if (summaries.length === 0) return ''
  if (summaries.length === 1) return summaries[0]

  return summaries
    .map((s, i) => `### 部分 ${i + 1}\n\n${s}`)
    .join('\n\n---\n\n')
}

/**
 * 获取分片摘要的合并 Prompt
 */
export function getMergePrompt(combinedSummaries: string, language: string): string {
  const langMap: Record<string, string> = {
    auto: '与原文一致',
    zh: '中文',
    en: 'English',
    ja: '日本語',
    ko: '한국어',
  }

  return `以下是同一篇长文各部分的摘要。请将它们合并为一个连贯的完整摘要。

## 输出要求
- 格式：Markdown
- 语言：${langMap[language] ?? '与原文一致'}
- 去除重复内容
- 保持逻辑连贯
- 包含：一句话总结 + 核心要点 + 关键数据

## 各部分摘要
${combinedSummaries}`
}
