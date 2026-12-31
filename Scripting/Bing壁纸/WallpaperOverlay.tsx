import { HStack, Spacer, Text, VStack } from 'scripting'
import {
  buildFallbackTitle,
  type CopyrightParts,
  type TextOverlayLayout,
  splitCopyrightParts,
} from './utils/wallpaper-text'

export type WallpaperTextOverlayProps = {
  title: string
  copyright: string
  showTitle: boolean
  showCopyright: boolean
  layout: TextOverlayLayout
}


/**
 * 图片上的标题 / 版权文字层
 * 主界面预览与小组件共用同一套排版，只有 layout 不同
 */
export const WallpaperTextOverlay = ({
  title,
  copyright,
  showTitle,
  showCopyright,
  layout,
}: WallpaperTextOverlayProps) => {
  if (!showTitle && !showCopyright) return null

  const copyrightParts: CopyrightParts = splitCopyrightParts(copyright)

  return (
    <VStack spacing={0}>
      <Spacer />

      <HStack
        spacing={0}
        alignment="bottom"
        background={{
          colors: [
            'rgba(0,0,0,0)',
            'rgba(0,0,0,0.55)',
            'rgba(0,0,0,0.72)',
          ],
          startPoint: 'top',
          endPoint: 'bottom',
        }}
      >
        <VStack
          alignment="leading"
          spacing={layout.contentSpacing}
          padding={layout.padding}
        >
          {showTitle && (
            <Text
              font="headline"
              foregroundStyle="#ffffff"
              lineLimit={layout.titleLineLimit}
              shadow={{ color: 'rgba(0,0,0,0.45)', radius: 3 }}
            >
              {buildFallbackTitle(title)}
            </Text>
          )}

          {showCopyright && (
            <VStack alignment="leading" spacing={layout.copyrightSpacing}>
              <Text
                font="caption"
                foregroundStyle="#f2f2f2"
                lineLimit={layout.copyrightLineLimit}
                shadow={{ color: 'rgba(0,0,0,0.45)', radius: 3 }}
              >
                {copyrightParts.description}
              </Text>
              {!!copyrightParts.credit && (
                <Text
                  font="caption2"
                  foregroundStyle="#d9d9d9"
                  lineLimit={1}
                  shadow={{ color: 'rgba(0,0,0,0.45)', radius: 3 }}
                >
                  {copyrightParts.credit}
                </Text>
              )}
            </VStack>
          )}
        </VStack>

        <Spacer />
      </HStack>
    </VStack>
  )
}
