/**
 * 壁纸文案与文字叠加布局的共享定义
 * 供主界面预览与小组件复用，避免两处各写一份
 */

export type CopyrightParts = {
  description: string
  credit: string
}

export type EdgeInsets = {
  top: number
  bottom: number
  leading: number
  trailing: number
}

export type TextOverlayLayout = {
  contentSpacing: number
  copyrightSpacing: number
  padding: EdgeInsets
  titleLineLimit: number
  copyrightLineLimit: number
}

/**
 * 标题为空时的兜底文案
 */
export const buildFallbackTitle = (title: string): string => {
  return title.trim() || 'Bing 每日壁纸'
}

/**
 * 版权为空时的兜底文案
 */
export const buildFallbackCopyright = (copyright: string): string => {
  return copyright.trim() || '每日精选图片'
}

/**
 * 把 Bing 的版权串拆成「描述」与「署名」两部分
 * 形如：覆霜的红叶杜鹃 (© avoferten/Shutterstock)
 */
export const splitCopyrightParts = (copyright: string): CopyrightParts => {
  const normalizedCopyright: string = buildFallbackCopyright(copyright)
  const match: RegExpMatchArray | null = normalizedCopyright.match(
    /^(.*)\s*\(©\s*(.*)\)$/,
  )

  if (!match) {
    return {
      description: normalizedCopyright,
      credit: '',
    }
  }

  return {
    description: match[1].trim(),
    credit: `© ${match[2].trim()}`,
  }
}

/**
 * 中号组件：内容压在图片底部，左右留白较小
 */
export const MEDIUM_TEXT_LAYOUT: TextOverlayLayout = {
  contentSpacing: 4,
  copyrightSpacing: 2,
  padding: {
    top: 8,
    bottom: 8,
    leading: 8,
    trailing: 12,
  },
  titleLineLimit: 2,
  copyrightLineLimit: 2,
}

/**
 * 大号组件：同样底部对齐，不再使用硬编码左边距，
 * 避免不同机型 / 平板 / extraLarge 下文字错位
 */
export const LARGE_TEXT_LAYOUT: TextOverlayLayout = {
  contentSpacing: 4,
  copyrightSpacing: 3,
  padding: {
    top: 12,
    bottom: 8,
    leading: 10,
    trailing: 16,
  },
  titleLineLimit: 2,
  copyrightLineLimit: 3,
}
