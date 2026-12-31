import { Image, Spacer, Text, VStack, ZStack } from 'scripting'
import { WallpaperTextOverlay } from './WallpaperOverlay'
import { LARGE_TEXT_LAYOUT, MEDIUM_TEXT_LAYOUT } from './utils/wallpaper-text'

/**
 * 小组件渲染的唯一实现
 * widget.tsx 与首页预览都用它，保证预览和桌面上的真实组件完全一致
 */

export type WidgetSurfaceProps = {
  family: string
  imageUrl: string
  localImagePath?: string
  title: string
  copyright: string
  showTitle: boolean
  showCopyright: boolean
}

/**
 * 各尺寸的宽高比，用于首页按真实比例预览
 */
export const widgetAspectRatio = (family: string): number => {
  switch (family) {
    case 'systemMedium':
      return 338 / 158
    case 'systemLarge':
      return 338 / 354
    case 'systemExtraLarge':
      return 1.6
    default:
      return 1
  }
}

const SurfaceBackground = ({
  imageUrl,
  localImagePath,
}: {
  imageUrl: string
  localImagePath?: string
}) => {
  if (localImagePath) {
    return (
      <Image filePath={localImagePath} resizable={true} scaleToFill={true} />
    )
  }

  return <Image imageUrl={imageUrl} resizable={true} scaleToFill={true} />
}

const UnsupportedSurface = () => {
  return (
    <VStack spacing={6} alignment="center" padding={12}>
      <Image
        systemName="photo.fill"
        font="title2"
        foregroundStyle="systemBlue"
      />
      <Text font="caption" foregroundStyle="secondaryLabel">
        暂未适配
      </Text>
    </VStack>
  )
}

export const WidgetSurface = ({
  family,
  imageUrl,
  localImagePath,
  title,
  copyright,
  showTitle,
  showCopyright,
}: WidgetSurfaceProps) => {
  if (family === 'systemSmall') {
    return (
      <ZStack>
        <SurfaceBackground imageUrl={imageUrl} localImagePath={localImagePath} />
      </ZStack>
    )
  }

  const isSupported: boolean =
    family === 'systemMedium' ||
    family === 'systemLarge' ||
    family === 'systemExtraLarge'

  if (!isSupported) {
    return <UnsupportedSurface />
  }

  const layout =
    family === 'systemLarge' || family === 'systemExtraLarge'
      ? LARGE_TEXT_LAYOUT
      : MEDIUM_TEXT_LAYOUT

  // 图片挂在铺满的 VStack 背景上，文字层才能拿到真实宽度正常换行并左对齐
  return (
    <VStack
      spacing={0}
      background={{
        content: (
          <SurfaceBackground imageUrl={imageUrl} localImagePath={localImagePath} />
        ),
        alignment: 'center',
      }}
    >
      <Spacer />
      <WallpaperTextOverlay
        title={title}
        copyright={copyright}
        showTitle={showTitle}
        showCopyright={showCopyright}
        layout={layout}
      />
    </VStack>
  )
}
