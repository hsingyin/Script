import {
  Button,
  HStack,
  Image,
  List,
  Navigation,
  NavigationStack,
  Picker,
  ProgressView,
  Script,
  Section,
  Spacer,
  Text,
  Toggle,
  VStack,
  Widget,
} from 'scripting'
import { useEffect, useRef, useState } from 'scripting'
import {
  APP_VERSION,
  cacheExpireOptions,
  displayModeOptions,
  formatCacheAge,
  formatDate,
  getCurrentSettings,
  getNextDailyRefreshDate,
  imageQualityOptions,
  loadWallpaperState,
  resolveWallpaper,
  setAutoRefresh,
  setCacheExpireMinutes,
  setDisplayMode,
  setImageQuality,
  setManualDate,
  setShowCopyright,
  setShowTitle,
  waitForStorageFlush,
  type BingSettings,
  type WallpaperData,
  type WallpaperDisplayMode,
  type WallpaperState,
} from './utils/bing-service'
import { ImageCacheManager } from './utils/image-cache'
import { WidgetSurface, widgetAspectRatio } from './WidgetSurface'

const formatMegabytes = (bytes: number): string => {
  if (bytes <= 0) return '0 MB'
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const qualityLabel = (value: string): string => {
  const matched = imageQualityOptions.find(
    (option: { label: string; value: string }) => option.value === value,
  )
  return matched ? matched.label : value
}

const cacheExpireLabel = (minutes: number): string => {
  const matched = cacheExpireOptions.find(
    (option: { label: string; value: number }) => option.value === minutes,
  )
  return matched ? matched.label : `${minutes} 分钟`
}

const widgetPreviewOptions: { label: string; value: WidgetPreviewFamily }[] = [
  { label: '小号', value: 'systemSmall' },
  { label: '中号', value: 'systemMedium' },
  { label: '大号', value: 'systemLarge' },
]

const canPreviewWidget = (): boolean =>
  Script.env === 'index' ||
  Script.env === 'home_screen' ||
  Script.env === 'camera_control'

type WidgetPreviewFamily = 'systemSmall' | 'systemMedium' | 'systemLarge'

/**
 * Bing 壁纸设置页
 */
const BingWallpaperPage = () => {
  const dismiss = Navigation.useDismiss()
  const inFlight = useRef<boolean>(false)

  const [settings, setSettings] = useState<BingSettings>(() => getCurrentSettings())
  const [wallpapers, setWallpapers] = useState<WallpaperData[]>([])
  const [current, setCurrent] = useState<WallpaperData | null>(null)
  const [cachedImagePath, setCachedImagePath] = useState<string>('')
  const [manualDateUnavailable, setManualDateUnavailable] = useState<boolean>(false)

  const [loading, setLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [staleCache, setStaleCache] = useState<boolean>(false)
  const [sourceName, setSourceName] = useState<string>('')
  const [fetchedAt, setFetchedAt] = useState<number>(0)
  const [cacheSummary, setCacheSummary] = useState<string>('统计中…')
  const [previewFamily, setPreviewFamily] = useState<WidgetPreviewFamily>('systemMedium')
  const [previewingWidget, setPreviewingWidget] = useState<boolean>(false)

  const refreshCacheSummary = async (): Promise<void> => {
    const stats = await ImageCacheManager.getCacheStats()
    setCacheSummary(
      stats.totalFiles === 0
        ? '暂无缓存'
        : `${stats.totalFiles} 张 · ${formatMegabytes(stats.totalSize)}`,
    )
  }

  /**
   * 设置写完到小组件读之间有时序问题，统一延迟一下再通知刷新
   */
  const syncWidget = async (): Promise<void> => {
    await waitForStorageFlush()
    Widget.reloadAll()
  }

  /**
   * 先把界面画出来，图片缓存放后台做，避免首帧卡住等下载
   */
  const warmImageCache = async (url: string): Promise<void> => {
    try {
      const cachedPath: string | null = await ImageCacheManager.getCachedImagePath(url)
      if (cachedPath) setCachedImagePath(cachedPath)
    } catch (error: unknown) {
      console.error('缓存图片失败:', error)
    }
  }

  const applyState = async (state: WallpaperState): Promise<void> => {
    setSettings(state.settings)
    setWallpapers(state.wallpapers)
    setCurrent(state.current)
    setManualDateUnavailable(state.manualDateUnavailable)
    setSourceName(state.sourceName)
    setFetchedAt(state.fetchedAt)
    setStaleCache(state.staleCache)

    // 同步命中就立即用本地图，未命中先显示网络图
    setCachedImagePath(ImageCacheManager.getExistingPath(state.current.imageUrl) || '')
    void warmImageCache(state.current.imageUrl)

    // 清理与统计都是后台任务，不阻塞首屏
    void ImageCacheManager.trimToUrls(
      state.wallpapers.map((item: WallpaperData) => item.imageUrl),
    )
    void refreshCacheSummary()
  }

  const load = async (forceRefresh: boolean): Promise<void> => {
    if (inFlight.current) return
    inFlight.current = true
    setLoading(true)
    setErrorMessage('')

    try {
      const state = await loadWallpaperState(forceRefresh)
      await applyState(state)
    } catch (error: unknown) {
      console.error('加载壁纸失败:', error)
      setErrorMessage(
        error instanceof Error ? error.message : '加载壁纸失败，请检查网络',
      )
    } finally {
      setLoading(false)
      inFlight.current = false
    }
  }

  /**
   * 只改设置、不重新联网：用当前列表就地重解析
   */
  const updateLocalSettings = async (next: BingSettings): Promise<void> => {
    setSettings(next)

    if (wallpapers.length > 0) {
      const resolved = resolveWallpaper(wallpapers, next)
      setCurrent(resolved.current)
      setManualDateUnavailable(resolved.manualDateUnavailable)

      setCachedImagePath(
        ImageCacheManager.getExistingPath(resolved.current.imageUrl) || '',
      )
      void warmImageCache(resolved.current.imageUrl)
    }

    await syncWidget()
  }

  const handleDisplayModeChange = async (mode: string): Promise<void> => {
    const nextMode: WallpaperDisplayMode = mode as WallpaperDisplayMode

    // 首次切到手动模式时，用当前显示的日期作为默认选择，避免 Picker 空值
    if (nextMode === 'manual' && !settings.selectedDate && current) {
      await updateLocalSettings(setManualDate(current.key))
      return
    }

    await updateLocalSettings(setDisplayMode(nextMode))
  }

  const handleDateChange = async (key: string): Promise<void> => {
    await updateLocalSettings(setManualDate(key))
  }

  const handleUseLatest = async (): Promise<void> => {
    await updateLocalSettings(setDisplayMode('latest'))
  }

  const handleQualityChange = async (quality: string): Promise<void> => {
    setImageQuality(quality)
    // 图片质量变了，URL 也跟着变，需要按新质量重建列表（读缓存，不联网）
    try {
      const state = await loadWallpaperState(false)
      await applyState(state)
    } catch (error: unknown) {
      console.error('切换图片质量失败:', error)
      setSettings(getCurrentSettings())
    }
    await syncWidget()
  }

  const handleCacheExpireChange = async (minutes: number): Promise<void> => {
    await updateLocalSettings(setCacheExpireMinutes(minutes))
  }

  const handleAutoRefreshChange = async (value: boolean): Promise<void> => {
    await updateLocalSettings(setAutoRefresh(value))
  }

  const handleShowTitleChange = async (value: boolean): Promise<void> => {
    await updateLocalSettings(setShowTitle(value))
  }

  const handleShowCopyrightChange = async (value: boolean): Promise<void> => {
    await updateLocalSettings(setShowCopyright(value))
  }

  const handleRefresh = async (): Promise<void> => {
    await load(true)
  }

  const handleClearCache = async (): Promise<void> => {
    try {
      await ImageCacheManager.clearAllCache()
      setCachedImagePath('')
      await refreshCacheSummary()
      await syncWidget()
      console.log('图片缓存已清除')
    } catch (error: unknown) {
      console.error('清除缓存失败:', error)
    }
  }

  /**
   * 调用系统组件预览器，看到的是桌面上的真实渲染
   */
  const handlePreviewWidget = async (): Promise<void> => {
    if (previewingWidget) return
    setPreviewingWidget(true)

    try {
      await Widget.preview({ family: previewFamily })
    } catch (error: unknown) {
      console.error('组件预览失败:', error)
    } finally {
      setPreviewingWidget(false)
    }
  }

  useEffect(() => {
    console.log('[Page] effect run')
    void load(false)
  }, [])

  const nextRefreshDate: Date = getNextDailyRefreshDate()

  if (loading && !current) {
    return (
      <NavigationStack>
        <List navigationTitle="Bing 壁纸">
          <Section>
            <HStack spacing={10} alignment="center">
              <ProgressView />
              <Text font="body" foregroundStyle="secondaryLabel">
                正在加载壁纸…
              </Text>
            </HStack>
          </Section>
        </List>
      </NavigationStack>
    )
  }

  if (!current) {
    return (
      <NavigationStack>
        <List
          navigationTitle="Bing 壁纸"
          toolbar={{
            cancellationAction: <Button title="完成" action={dismiss} />,
          }}
        >
          <Section>
            <VStack spacing={12} alignment="leading">
              <HStack spacing={10} alignment="center">
                <Image
                  systemName="wifi.exclamationmark"
                  font="title2"
                  foregroundStyle="systemOrange"
                />
                <Text font="headline">无法加载壁纸</Text>
              </HStack>

              <Text font="footnote" foregroundStyle="secondaryLabel">
                {errorMessage || '请检查网络连接后重试'}
              </Text>

              <Button title="重新加载" action={() => void load(true)} />
            </VStack>
          </Section>
        </List>
      </NavigationStack>
    )
  }

  return (
    <NavigationStack>
      <List
        navigationTitle="Bing 壁纸"
        navigationBarTitleDisplayMode="large"
        toolbar={{
          cancellationAction: <Button title="完成" action={dismiss} />,
        }}
      >
        <Section header={<Text font="headline">显示配置</Text>}>
          <Picker
            title="显示模式"
            value={settings.displayMode}
            onChanged={(value: string | number) =>
              void handleDisplayModeChange(String(value))
            }
          >
            {displayModeOptions.map(
              (option: { label: string; value: WallpaperDisplayMode }) => (
                <Text key={option.value} tag={option.value} font="body">
                  {option.label}
                </Text>
              ),
            )}
          </Picker>

          {settings.displayMode === 'manual' ? (
            <Picker
              title="指定日期"
              value={settings.selectedDate}
              onChanged={(value: string) => void handleDateChange(value)}
            >
              {wallpapers.map((item: WallpaperData) => (
                <Text key={item.key} tag={item.key} font="body">
                  {item.displayDate}
                </Text>
              ))}
            </Picker>
          ) : (
            <HStack alignment="center">
              <Text font="body" foregroundStyle="secondaryLabel">
                指定日期
              </Text>
              <Spacer />
              <Text font="caption" foregroundStyle="tertiaryLabel">
                仅手动模式可操作
              </Text>
            </HStack>
          )}

          {manualDateUnavailable && (
            <VStack spacing={8} alignment="leading">
              <Text font="footnote" foregroundStyle="secondaryLabel">
                所选日期（{formatDate(settings.selectedDate)}
                ）已不在最近 8 天内，当前显示最新壁纸，你的选择仍被保留。
              </Text>
              <Button
                title="改用最新壁纸"
                action={() => void handleUseLatest()}
              />
            </VStack>
          )}

          <Toggle
            title="显示标题"
            value={settings.showTitle}
            onChanged={(value: boolean) => void handleShowTitleChange(value)}
          />

          <Toggle
            title="显示版权信息"
            value={settings.showCopyright}
            onChanged={(value: boolean) => void handleShowCopyrightChange(value)}
          />
        </Section>

        <Section
          header={<Text font="headline">组件预览</Text>}
          footer={
            <Text font="caption" foregroundStyle="secondaryLabel">
              与桌面组件使用同一套渲染，比例按真实尺寸。点下方按钮可在系统预览器里查看。
            </Text>
          }
        >
          <Picker
            title="预览尺寸"
            value={previewFamily}
            onChanged={(value: string | number) =>
              setPreviewFamily(value as WidgetPreviewFamily)
            }
          >
            {widgetPreviewOptions.map(
              (option: { label: string; value: WidgetPreviewFamily }) => (
                <Text key={option.value} tag={option.value} font="body">
                  {option.label}
                </Text>
              ),
            )}
          </Picker>

          <VStack
            spacing={0}
            frame={{
              maxWidth: previewFamily === 'systemSmall' ? 170 : 'infinity',
            }}
            aspectRatio={{
              value: widgetAspectRatio(previewFamily),
              contentMode: 'fit',
            }}
            clipShape={{ type: 'rect', cornerRadius: 20 }}
          >
            <WidgetSurface
              family={previewFamily}
              imageUrl={current.imageUrl}
              localImagePath={cachedImagePath || undefined}
              title={current.title}
              copyright={current.copyright}
              showTitle={settings.showTitle}
              showCopyright={settings.showCopyright}
            />
          </VStack>

          {canPreviewWidget() && (
            <Button
              title={previewingWidget ? '正在打开预览…' : '在组件预览器中查看'}
              action={() => void handlePreviewWidget()}
              disabled={previewingWidget}
            />
          )}
        </Section>

        <Section header={<Text font="headline">数据与更新</Text>}>
          <Picker
            title="图片质量"
            value={settings.imageQuality}
            onChanged={(value: string) => void handleQualityChange(value)}
          >
            {imageQualityOptions.map(
              (option: { label: string; value: string }) => (
                <Text key={option.value} tag={option.value} font="body">
                  {option.label}
                </Text>
              ),
            )}
          </Picker>

          <Picker
            title="数据有效期"
            value={settings.cacheExpireMinutes}
            onChanged={(value: number) => void handleCacheExpireChange(value)}
          >
            {cacheExpireOptions.map(
              (option: { label: string; value: number }) => (
                <Text key={option.value} tag={option.value} font="body">
                  {option.label}
                </Text>
              ),
            )}
          </Picker>

          <Toggle
            title="每天 9:00 自动更新"
            value={settings.autoRefresh}
            onChanged={(value: boolean) => void handleAutoRefreshChange(value)}
          />

          <HStack alignment="center">
            <Text font="body">上次更新</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {formatCacheAge(fetchedAt)}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">数据来源</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {sourceName || '未知'}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">图片缓存</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {cacheSummary}
            </Text>
          </HStack>

          {(staleCache || !!errorMessage) && (
            <Text font="footnote" foregroundStyle="systemOrange">
              {staleCache
                ? '网络不可用，正在显示上次成功获取的数据'
                : `刷新失败：${errorMessage}`}
            </Text>
          )}
        </Section>

        <Section header={<Text font="headline">详细信息</Text>}>
          <HStack alignment="center">
            <Text font="body">壁纸日期</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {current.displayDate}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">显示模式</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {settings.displayMode === 'manual' ? '手动指定日期' : '最新壁纸'}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">标题</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel" lineLimit={2}>
              {current.title}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">版权信息</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel" lineLimit={2}>
              {current.copyright}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">图片质量</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {qualityLabel(settings.imageQuality)}
            </Text>
          </HStack>

          <HStack alignment="center">
            <Text font="body">数据有效期</Text>
            <Spacer />
            <Text font="body" foregroundStyle="secondaryLabel">
              {cacheExpireLabel(settings.cacheExpireMinutes)}
            </Text>
          </HStack>
        </Section>

        <Section
          footer={
            <VStack spacing={8} alignment="leading">
              <Text font="footnote" foregroundStyle="secondaryLabel">
                Bing 壁纸 v{APP_VERSION}
                {'\n'}
                每天 9:00 后自动更新，下次计划：
                {`${nextRefreshDate.getMonth() + 1}月${nextRefreshDate.getDate()}日 9:00`}
              </Text>
              <Text font="caption2" foregroundStyle="tertiaryLabel">
                数据来自 Bing 官方接口，镜像源作为兜底
              </Text>
            </VStack>
          }
        >
          <Button
            title={loading ? '正在刷新…' : '刷新壁纸数据'}
            action={() => void handleRefresh()}
            disabled={loading}
          />
          <Button title="清除图片缓存" action={() => void handleClearCache()} />
        </Section>
      </List>
    </NavigationStack>
  )
}

export default BingWallpaperPage
