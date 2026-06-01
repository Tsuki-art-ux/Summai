import type { SummaryMode, ExtractedContent, PageType } from '@/types'

/**
 * 获取通用文章摘要 Prompt
 */
export function getArticlePrompt(
  content: ExtractedContent,
  mode: SummaryMode,
  language: string
): string {
  const langInstruction = getLanguageInstruction(language, content.text)

  switch (mode) {
    case 'brief':
      return getBriefPrompt(content, langInstruction)
    case 'detailed':
      return getDetailedPrompt(content, langInstruction)
    case 'bullet':
    default:
      return getBulletPrompt(content, langInstruction)
  }
}

/**
 * 获取 YouTube 视频摘要 Prompt
 */
export function getYouTubePrompt(
  content: ExtractedContent,
  language: string
): string {
  const subtitles = content.metadata?.subtitles
    ?.map((cue) => `[${formatTime(cue.startTime)}] ${cue.text}`)
    .join('\n') ?? content.text

  const langInstruction = getLanguageInstruction(language, content.text)

  return `你是一个视频内容摘要助手。请基于以下字幕内容生成视频摘要。

## 输出要求
- 格式：Markdown
- 包含：
  1. **视频主题**（一句话）
  2. **关键要点**（按内容逻辑分组，非简单时间线，5-8 条）
  3. **重要时间节点**（如有关键转折或重要信息）
  4. **总结**（视频的核心信息）
${langInstruction}

## 视频信息
- 标题：${content.title}
- 频道：${content.metadata?.channelName ?? '未知'}
- 时长：${content.metadata?.duration ?? '未知'}

## 字幕内容
${subtitles}`
}

/**
 * 获取论文/技术文档摘要 Prompt
 */
export function getPaperPrompt(
  content: ExtractedContent,
  language: string
): string {
  const langInstruction = getLanguageInstruction(language, content.text)

  return `你是一个学术论文摘要助手。请对以下论文/技术文档生成结构化摘要。

## 输出要求
- 格式：Markdown
- 包含：
  1. **研究主题**（一句话）
  2. **核心贡献**（3-5 条）
  3. **方法论概要**
  4. **关键发现/结论**
  5. **局限性和未来方向**（如有提及）
${langInstruction}

## 文档信息
- 标题：${content.title}
- 域名：${content.domain}
- 类型：${content.type}
${content.metadata?.author ? `- 作者：${content.metadata.author}` : ''}
${content.metadata?.referenceCount ? `- 引用数量：${content.metadata.referenceCount}` : ''}

## 正文内容
${content.text}`
}

/**
 * 根据 Prompt 模板渲染（高级用户自定义）
 */
export function renderTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let result = template
  for (const [key, value] of Object.entries(variables)) {
    result = result.replaceAll(`{${key}}`, value)
  }
  return result
}

// ---------- 内部辅助函数 ----------

function getBulletPrompt(content: ExtractedContent, langInstruction: string): string {
  return `你是一个专业的内容摘要助手。请对以下网页内容生成结构化摘要。

## 输出要求
- 格式：Markdown
- 包含：
  1. **一句话总结**（不超过 50 字）
  2. **核心要点**（3-5 条，每条不超过 30 字）
  3. **关键数据**（如有具体数字、统计、结论，单独列出）
  4. **原文结论**（如有明确结论）
${langInstruction}
- 不要添加原文中没有的信息
- 不要使用"本文"、"该文"等指代，直接陈述内容

## 页面信息
- 标题：${content.title}
- 域名：${content.domain}
- 类型：${content.type}
- 原文字数：${content.wordCount}

## 正文内容
${content.text}`
}

function getBriefPrompt(content: ExtractedContent, langInstruction: string): string {
  return `请用一段话（不超过 100 字）概括以下内容的要点。
${langInstruction}

标题：${content.title}
域名：${content.domain}

内容：
${content.text}`
}

function getDetailedPrompt(content: ExtractedContent, langInstruction: string): string {
  return `请对以下内容生成详细摘要，保留原文的章节结构。

## 输出要求
- 格式：Markdown
- 按原文的章节/段落逻辑分组
- 每个章节用 2-3 句话概括
- 保留关键论点和论据
- 标注关键引用或数据
${langInstruction}

## 内容
标题：${content.title}
域名：${content.domain}

${content.text}`
}

function getLanguageInstruction(language: string, text: string): string {
  if (language !== 'auto') {
    const langMap: Record<string, string> = {
      zh: '中文',
      en: 'English',
      ja: '日本語',
      ko: '한국어',
    }
    return `- 语言：${langMap[language] ?? language}`
  }

  // 自动检测
  const chineseRatio = (text.match(/[一-鿿]/g) || []).length / Math.max(text.length, 1)
  if (chineseRatio > 0.1) {
    return '- 语言：中文'
  }
  const japaneseRatio = (text.match(/[぀-ゟ゠-ヿ]/g) || []).length / Math.max(text.length, 1)
  if (japaneseRatio > 0.05) {
    return '- 语言：日本語'
  }
  return '- 语言：与原文一致'
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * 根据页面类型选择合适的 Prompt
 */
export function getPromptForContent(
  content: ExtractedContent,
  mode: SummaryMode,
  language: string
): string {
  switch (content.type) {
    case 'youtube':
      return getYouTubePrompt(content, language)
    case 'paper':
      return getPaperPrompt(content, language)
    default:
      return getArticlePrompt(content, mode, language)
  }
}
