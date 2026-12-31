import { Image, Text, VStack, Widget } from 'scripting'
import {
  getNextDailyRefreshDate,
  loadWallpaperState,
  shouldRefresh,
} from './utils/bing-service'
import { ImageCacheManager } from './utils/image-cache'
import { WidgetSurface } from './WidgetSurface'

/**
 * 出错后 15 分钟再试一次，避免一直停在错误页
 */
const ERROR_RETRY_DELAY_MS = 15 * 60 * 1000

const ErrorWidget = ({ message }: { message: string }) => {
  return (
    <VStack spacing={8} alignment="center" padding={16}>
      <Image
        systemName="wifi.exclamationmark"
        font="title2"
        foregroundStyle="systemOrange"
      />
      <Text font="body">Bing 壁纸</Text>
      <Text font="caption" foregroundStyle="secondaryLabel" lineLimit={2}>
        {message}
      </Text>
    </VStack>
  )
}

const presentWidget = async (): Promise<void> => {
  const forceRefresh: boolean = shouldRefresh()
  const state = await loadWallpaperState(forceRefresh)

  const localImagePath: string | null =
    await ImageCacheManager.getCachedImagePath(state.current.imageUrl)

  Widget.present(
    <WidgetSurface
      family={Widget.family}
      imageUrl={state.current.imageUrl}
      localImagePath={localImagePath || undefined}
      title={state.current.title}
      copyright={state.current.copyright}
      showTitle={state.settings.showTitle}
      showCopyright={state.settings.showCopyright}
    />,
    {
      policy: 'after',
      date: getNextDailyRefreshDate(),
    },
  )
}

presentWidget().catch((error: unknown) => {
  console.error('小组件加载失败:', error)
  const message: string =
    error instanceof Error && error.message
      ? error.message
      : '加载失败，请稍后重试'

  Widget.present(<ErrorWidget message={message} />, {
    policy: 'after',
    date: new Date(Date.now() + ERROR_RETRY_DELAY_MS),
  })
})
