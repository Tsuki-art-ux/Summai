import type { PageType } from '@/types'
import { PAGE_TYPE_RULES } from '@/lib/constants'

/**
 * 检测当前页面类型
 */
export function detectPageType(url: string): PageType {
  for (const rule of PAGE_TYPE_RULES) {
    if (rule.pattern.test(url)) {
      return rule.type as PageType
    }
  }
  return 'article'
}

/**
 * 获取页面类型的显示标签
 */
export function getPageTypeLabel(url: string): string {
  for (const rule of PAGE_TYPE_RULES) {
    if (rule.pattern.test(url)) {
      return rule.label
    }
  }
  return '网页'
}
