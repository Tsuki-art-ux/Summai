import type { ExtractionQuality, PageType } from '@/types'
import { QUALITY_THRESHOLDS, MIN_CONTENT_LENGTH } from './constants'

/**
 * 使用 Readability 算法提取页面正文。
 * 此函数运行在 content script 中，接收已序列化的 HTML。
 */

/**
 * 计算提取内容质量评分
 */
export function calculateQualityScore(params: {
  text: string
  title: string
  hasArticle: boolean
  hasMain: boolean
  textDensity: number
}): ExtractionQuality {
  const { text, title, hasArticle, hasMain, textDensity } = params

  let score = 50 // 基础分
  let reason = ''
  let confidence: 'high' | 'medium' | 'low' = 'medium'

  // 有标题加分
  if (title && title.length > 0) {
    score += 10
  }

  // 有语义标签加分
  if (hasArticle) {
    score += 15
    reason += '包含 <article> 标签。'
  } else if (hasMain) {
    score += 10
    reason += '包含 <main> 标签。'
  } else {
    reason += '无语义标签，使用启发式提取。'
  }

  // 内容长度评分
  const wordCount = text.length
  if (wordCount > 2000) {
    score += 10
    reason += '内容丰富。'
  } else if (wordCount > 500) {
    score += 5
    reason += '内容适中。'
  } else if (wordCount < MIN_CONTENT_LENGTH) {
    score -= 30
    reason += '内容过短。'
  }

  // 文本密度评分（文本占比越高越好）
  if (textDensity > 0.7) {
    score += 10
    reason += '文本密度高。'
  } else if (textDensity < 0.3) {
    score -= 10
    reason += '文本密度低，可能包含大量非文本内容。'
  }

  // 限制在 0-100
  score = Math.max(0, Math.min(100, score))

  // 置信度
  if (score >= QUALITY_THRESHOLDS.good) {
    confidence = 'high'
  } else if (score >= QUALITY_THRESHOLDS.acceptable) {
    confidence = 'medium'
  } else {
    confidence = 'low'
  }

  return { score, reason: reason.trim(), confidence }
}

/**
 * 检测内容是否过短
 */
export function isContentTooShort(text: string): boolean {
  return text.trim().length < MIN_CONTENT_LENGTH
}

/**
 * 计算预估阅读时间（分钟）
 */
export function estimateReadingTime(text: string): number {
  const wordCount = text.length
  // 中文 ~400 字/分钟，英文 ~230 词/分钟
  const chineseRatio = (text.match(/[一-鿿]/g) || []).length / Math.max(wordCount, 1)
  const speed = chineseRatio > 0.3 ? 400 : 230
  return Math.max(1, Math.ceil(wordCount / speed))
}

/**
 * 计算文本密度
 */
export function calculateTextDensity(html: string, text: string): number {
  if (!html || html.length === 0) return 0
  return text.length / html.length
}

/**
 * 提取 HTML 中的元数据
 */
export function extractMetadataFromHtml(doc: Document): {
  author?: string
  publishDate?: string
  tags?: string[]
  imageCount?: number
  codeBlockCount?: number
  hasLatex?: boolean
} {
  const result: Record<string, unknown> = {}

  // 作者
  const authorMeta =
    doc.querySelector('meta[name="author"]') ??
    doc.querySelector('meta[property="article:author"]')
  if (authorMeta) {
    result.author = authorMeta.getAttribute('content') ?? undefined
  }

  // 发布日期
  const dateMeta =
    doc.querySelector('meta[property="article:published_time"]') ??
    doc.querySelector('meta[name="date"]') ??
    doc.querySelector('time[datetime]')
  if (dateMeta) {
    result.publishDate =
      dateMeta.getAttribute('content') ??
      dateMeta.getAttribute('datetime') ??
      undefined
  }

  // 标签
  const tagElements = doc.querySelectorAll('meta[property="article:tag"]')
  if (tagElements.length > 0) {
    result.tags = Array.from(tagElements)
      .map((el) => el.getAttribute('content'))
      .filter((v): v is string => v !== null)
  }

  // 图片数量
  const images = doc.querySelectorAll('article img, main img')
  if (images.length > 0) {
    result.imageCount = images.length
  }

  // 代码块数量
  const codeBlocks = doc.querySelectorAll('pre code, pre')
  if (codeBlocks.length > 0) {
    result.codeBlockCount = codeBlocks.length
  }

  // LaTeX 检测
  const latexPatterns = doc.querySelectorAll(
    '[class*="math"], [class*="latex"], [class*="katex"], [class*="MathJax"]'
  )
  if (latexPatterns.length > 0) {
    result.hasLatex = true
  }

  return result
}

/**
 * 在 content script 中执行内容提取。
 * 返回序列化的结果供 Background 处理。
 */
export function extractPageContent(): {
  title: string
  text: string
  url: string
  html: string
  hasArticle: boolean
  hasMain: boolean
  metadata: ReturnType<typeof extractMetadataFromHtml>
} {
  const doc = document

  // 优先选择 article > main > [role="main"] > body
  let container: Element | null = doc.querySelector('article')
  const hasArticle = container !== null

  if (!container) {
    container = doc.querySelector('main, [role="main"]')
  }

  const hasMain = container !== null && !hasArticle

  if (!container) {
    // 启发式：找文本最密集的 div
    const divs = doc.querySelectorAll('div')
    let maxLength = 0
    let bestDiv: Element | null = null
    divs.forEach((div) => {
      // 排除导航、页脚、侧边栏
      const tagName = (div.closest('nav, footer, aside, header') === null)
      if (tagName) {
        const len = (div.textContent ?? '').length
        if (len > maxLength) {
          maxLength = len
          bestDiv = div
        }
      }
    })
    container = bestDiv ?? doc.body
  }

  const title =
    doc.querySelector('h1')?.textContent ??
    doc.title ??
    ''

  const text = cleanText(container.textContent ?? '')
  const html = container.innerHTML ?? ''

  return {
    title: title.trim(),
    text,
    url: location.href,
    html,
    hasArticle,
    hasMain,
    metadata: extractMetadataFromHtml(doc),
  }
}

/**
 * 清理提取的文本：去除多余空白、换行
 */
function cleanText(text: string): string {
  return text
    .replace(/\t/g, ' ')
    .replace(/ {2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * 检测页面类型
 */
export function detectPageType(url: string): PageType {
  const rules = [
    { pattern: /youtube\.com\/watch|youtu\.be\/|youtube\.com\/shorts\//, type: 'youtube' as PageType },
    { pattern: /arxiv\.org/, type: 'paper' as PageType },
    { pattern: /github\.com/, type: 'github' as PageType },
    { pattern: /medium\.com/, type: 'blog' as PageType },
    { pattern: /dev\.to|hackernoon\.com/, type: 'blog' as PageType },
    { pattern: /substack\.com/, type: 'newsletter' as PageType },
    { pattern: /zhihu\.com/, type: 'qa' as PageType },
    { pattern: /stackoverflow\.com/, type: 'qa' as PageType },
  ]

  for (const rule of rules) {
    if (rule.pattern.test(url)) return rule.type
  }

  return 'article'
}

/**
 * 从 URL 提取域名
 */
export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * 统计字数（中文按字计，英文按词计）
 */
export function countWords(text: string): number {
  const chineseChars = (text.match(/[一-鿿]/g) || []).length
  const withoutChinese = text.replace(/[一-鿿]/g, ' ')
  const englishWords = withoutChinese
    .split(/\s+/)
    .filter((w) => w.length > 0).length
  return chineseChars + englishWords
}
