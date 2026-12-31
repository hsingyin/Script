import { fetch } from 'scripting'

/**
 * Bing 壁纸图片数据（接口原始结构，只保留用到的字段）
 */
export type BingImage = {
  startdate: string
  enddate: string
  url: string
  urlbase: string
  copyright: string
  copyrightlink: string
  title: string
  fullstartdate?: string
  quiz?: string
  wp?: boolean
  hsh?: string
  drk?: number
  top?: number
  bot?: number
  hs?: unknown[]
}

/**
 * Bing API 响应
 */
export type BingApiResponse = {
  images: BingImage[]
}

/**
 * 壁纸展示数据
 * key：接口里的 startdate，用作唯一标识（Picker 的 tag）
 * displayDate：接口里的 enddate 格式化后的可读日期
 */
export type WallpaperData = {
  key: string
  imageUrl: string
  title: string
  copyright: string
  copyrightLink: string
  displayDate: string
}

/**
 * 显示模式
 */
export type WallpaperDisplayMode = 'latest' | 'manual'

/**
 * 数据源
 */
export type BingApiConfig = {
  name: string
  url: string
  description: string
}

/**
 * 设置结构
 */
export type BingSettings = {
  imageQuality: string
  selectedDate: string
  currentDisplayDate: string
  displayMode: WallpaperDisplayMode
  autoRefresh: boolean
  showTitle: boolean
  showCopyright: boolean
  cacheExpireMinutes: number
}

/**
 * 一次加载得到的完整状态，界面只需要这一份数据
 */
export type WallpaperState = {
  wallpapers: WallpaperData[]
  current: WallpaperData
  settings: BingSettings
  sourceName: string
  fetchedAt: number
  fromCache: boolean
  staleCache: boolean
  manualDateUnavailable: boolean
}

/**
 * 版本号只在这里维护一处
 */
export const APP_VERSION = '1.2.0'

/**
 * 官方接口：通常是三个源里最新的一条
 */
const OFFICIAL_BING_API_URL =
  'https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=zh-CN'

/**
 * 备用镜像源：内容可能比官方慢一天，仅作为兜底
 */
export const bingApiConfigs: BingApiConfig[] = [
  {
    name: '官方接口',
    url: OFFICIAL_BING_API_URL,
    description: 'Bing 首页图片归档接口，更新最及时',
  },
  {
    name: '镜像接口',
    url: 'https://raw.onmicrosoft.cn/Bing-Wallpaper-Action/main/data/zh-CN_update.json',
    description: 'GitHub 托管的每日数据，可能滞后一天',
  },
  {
    name: 'CDN 镜像',
    url: 'https://cdn.jsdelivr.net/gh/Bing-Wallpaper-Action/Bing-Wallpaper-Action@main/data/zh-CN_update.json',
    description: 'CDN 加速的备用数据源',
  },
]

/**
 * 图片质量选项（均已实测可用）
 */
export const imageQualityOptions: { label: string; value: string }[] = [
  { label: '标清 1366×768', value: '1366x768' },
  { label: '高清 1920×1080', value: '1920x1080' },
  { label: '超清 UHD（约 4MB）', value: 'UHD' },
]

/**
 * 显示模式选项
 */
export const displayModeOptions: { label: string; value: WallpaperDisplayMode }[] = [
  { label: '最新壁纸', value: 'latest' },
  { label: '手动指定日期', value: 'manual' },
]

/**
 * 数据有效期选项（分钟）
 */
export const cacheExpireOptions: { label: string; value: number }[] = [
  { label: '1 小时', value: 60 },
  { label: '6 小时', value: 360 },
  { label: '24 小时', value: 1440 },
]

// 存储键：设置与接口缓存分开，避免跨进程「整块读改写」互相覆盖
const SETTINGS_KEY = 'BingWallpaper.Settings.v2'
const CACHE_KEY = 'BingWallpaper.ApiCache.v1'
// 旧版把 settings / lastUpdate / cachedData 塞在同一个 key 里
const LEGACY_SETTINGS_KEY = 'BingWallpaper.Settings'

const DEFAULT_SETTINGS: BingSettings = {
  imageQuality: '1366x768',
  selectedDate: '',
  currentDisplayDate: '',
  displayMode: 'latest',
  autoRefresh: true,
  showTitle: true,
  showCopyright: true,
  cacheExpireMinutes: 1440,
}

/**
 * 从旧版存储里迁移设置（只取 settings 部分）
 */
const readLegacySettings = (): Partial<BingSettings> | null => {
  try {
    const legacy = Storage.get<{
      settings?: Partial<BingSettings> & { cacheExpireTime?: number }
    }>(LEGACY_SETTINGS_KEY)

    if (!legacy || !legacy.settings) return null

    const { cacheExpireTime, ...rest } = legacy.settings
    const mapped: Partial<BingSettings> = { ...rest }

    if (typeof cacheExpireTime === 'number' && cacheExpireTime > 0) {
      mapped.cacheExpireMinutes = cacheExpireTime
    }

    return mapped
  } catch (error: unknown) {
    console.error('读取旧版设置失败:', error)
    return null
  }
}

/**
 * 获取当前设置
 */
export const getCurrentSettings = (): BingSettings => {
  try {
    const savedSettings = Storage.get<Partial<BingSettings>>(SETTINGS_KEY)
    if (savedSettings) {
      return { ...DEFAULT_SETTINGS, ...savedSettings }
    }

    const legacySettings = readLegacySettings()
    if (legacySettings) {
      const migrated: BingSettings = { ...DEFAULT_SETTINGS, ...legacySettings }
      Storage.set(SETTINGS_KEY, migrated)
      Storage.remove(LEGACY_SETTINGS_KEY)
      return migrated
    }
  } catch (error: unknown) {
    console.error('读取设置失败:', error)
  }

  return { ...DEFAULT_SETTINGS }
}

/**
 * 保存设置
 */
export const saveSettings = (settings: BingSettings): boolean => {
  try {
    Storage.set(SETTINGS_KEY, settings)
    return true
  } catch (error: unknown) {
    console.error('保存设置失败:', error)
    return false
  }
}

/**
 * 更新设置
 */
export const updateSettings = (
  updater: (settings: BingSettings) => BingSettings,
): BingSettings => {
  const currentSettings: BingSettings = getCurrentSettings()
  const nextSettings: BingSettings = updater(currentSettings)
  saveSettings(nextSettings)
  return nextSettings
}

/**
 * Storage 是异步落盘的，小组件进程可能先读到旧值。
 * 写完设置后统一等一小段时间再通知刷新。
 */
export const waitForStorageFlush = (ms: number = 60): Promise<void> => {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

/**
 * 构建指定质量的图片 URL
 */
export const buildImageUrl = (urlbase: string, quality: string): string => {
  if (!urlbase) return ''
  const size: string = quality === 'UHD' ? 'UHD' : quality
  return `https://www.bing.com${urlbase}_${size}.jpg&pid=hp`
}

/**
 * 格式化日期显示（YYYYMMDD -> YYYY年MM月DD日）
 */
export const formatDate = (dateString: string): string => {
  if (!dateString || dateString.length !== 8) return dateString

  const year: string = dateString.substring(0, 4)
  const month: string = dateString.substring(4, 6)
  const day: string = dateString.substring(6, 8)

  return `${year}年${month}月${day}日`
}

/**
 * 把「上次更新时间」格式化成相对描述
 */
export const formatCacheAge = (timestamp: number): string => {
  if (!timestamp) return '从未更新'

  const diffMinutes: number = Math.max(0, Math.floor((Date.now() - timestamp) / 60000))

  if (diffMinutes < 1) return '刚刚'
  if (diffMinutes < 60) return `${diffMinutes} 分钟前`

  const diffHours: number = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} 小时前`

  return `${Math.floor(diffHours / 24)} 天前`
}

// ── 网络请求 ────────────────────────────────────────────────

const SOURCE_TIMEOUT_MS = 8000

/**
 * 给 fetch 加超时，避免网络卡住时小组件被系统直接掐掉
 */
function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} 请求超时`))
    }, ms)

    promise.then(
      (value: T) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

/**
 * 统一按 enddate 倒序，保证 images[0] 是最新的一张
 */
const normalizeImages = (images: BingImage[]): BingImage[] => {
  return images
    .filter((image: BingImage) => !!image.urlbase && !!image.startdate)
    .sort((a: BingImage, b: BingImage) =>
      (b.enddate || b.startdate).localeCompare(a.enddate || a.startdate),
    )
}

/**
 * 从单个数据源获取壁纸列表
 */
const fetchSource = async (config: BingApiConfig): Promise<BingApiResponse> => {
  const response = await fetch(config.url)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const data = (await response.json()) as BingApiResponse
  const images: BingImage[] = normalizeImages(data.images || [])

  if (images.length === 0) {
    throw new Error('返回数据为空')
  }

  return { images }
}

/**
 * 并发请求所有数据源，取「日期最新」的那份
 * 这样镜像源滞后一天也不会把官方数据顶掉
 */
const fetchAllSources = async (): Promise<{
  data: BingApiResponse
  sourceName: string
}> => {
  const tasks = bingApiConfigs.map((config: BingApiConfig, order: number) =>
    withTimeout(fetchSource(config), SOURCE_TIMEOUT_MS, config.name).then(
      (data: BingApiResponse) => ({ data, sourceName: config.name, order }),
    ),
  )

  const settled = await Promise.allSettled(tasks)
  const successes: { data: BingApiResponse; sourceName: string; order: number }[] = []
  const errors: string[] = []

  settled.forEach((result, index: number) => {
    if (result.status === 'fulfilled') {
      successes.push(result.value)
      return
    }

    const config: BingApiConfig | undefined = bingApiConfigs[index]
    const reason: string =
      result.reason instanceof Error ? result.reason.message : String(result.reason)
    errors.push(`${config ? config.name : `源 ${index}`}: ${reason}`)
  })

  if (successes.length === 0) {
    throw new Error(`所有数据源均失败（${errors.join(' | ')}）`)
  }

  successes.sort((a, b) => {
    const dateOrder: number = (b.data.images[0]?.enddate || '').localeCompare(
      a.data.images[0]?.enddate || '',
    )
    if (dateOrder !== 0) return dateOrder

    const countOrder: number = b.data.images.length - a.data.images.length
    if (countOrder !== 0) return countOrder

    return a.order - b.order
  })

  const best = successes[0]
  return { data: best.data, sourceName: best.sourceName }
}

// ── 缓存 ────────────────────────────────────────────────────

type CacheEntry = {
  data: BingApiResponse
  timestamp: number
  sourceName: string
}

const readCacheEntry = (): CacheEntry | null => {
  try {
    return Storage.get<CacheEntry>(CACHE_KEY)
  } catch (error: unknown) {
    console.error('读取数据缓存失败:', error)
    return null
  }
}

const isCacheFresh = (entry: CacheEntry, settings: BingSettings): boolean => {
  const ageMinutes: number = (Date.now() - entry.timestamp) / 60000
  return ageMinutes <= settings.cacheExpireMinutes
}

/**
 * 获取壁纸列表（优先缓存，失败时退回过期缓存）
 */
const fetchWallpaperData = async (
  forceRefresh: boolean,
): Promise<{
  data: BingApiResponse
  sourceName: string
  timestamp: number
  fromCache: boolean
  stale: boolean
}> => {
  const settings: BingSettings = getCurrentSettings()
  const cached: CacheEntry | null = readCacheEntry()

  if (!forceRefresh && cached && isCacheFresh(cached, settings)) {
    return {
      data: cached.data,
      sourceName: cached.sourceName,
      timestamp: cached.timestamp,
      fromCache: true,
      stale: false,
    }
  }

  try {
    const fresh = await fetchAllSources()
    const entry: CacheEntry = {
      data: fresh.data,
      sourceName: fresh.sourceName,
      timestamp: Date.now(),
    }
    Storage.set(CACHE_KEY, entry)

    return {
      data: entry.data,
      sourceName: entry.sourceName,
      timestamp: entry.timestamp,
      fromCache: false,
      stale: false,
    }
  } catch (error: unknown) {
    if (cached) {
      console.error('网络获取失败，使用过期缓存:', error)
      return {
        data: cached.data,
        sourceName: cached.sourceName,
        timestamp: cached.timestamp,
        fromCache: true,
        stale: true,
      }
    }

    throw error
  }
}

// ── 展示数据 ────────────────────────────────────────────────

const mapImageToWallpaperData = (
  image: BingImage,
  quality: string,
): WallpaperData => {
  return {
    key: image.startdate,
    imageUrl: buildImageUrl(image.urlbase, quality),
    title: image.title,
    copyright: image.copyright,
    copyrightLink: image.copyrightlink,
    displayDate: formatDate(image.enddate || image.startdate),
  }
}

/**
 * 按当前模式和用户选择解析要显示的那张壁纸
 * 手动日期失效时保留用户选择，只做展示降级
 */
export const resolveWallpaper = (
  wallpapers: WallpaperData[],
  settings: BingSettings,
): {
  current: WallpaperData
  manualDateUnavailable: boolean
} => {
  const fallback: WallpaperData | undefined = wallpapers[0]
  if (!fallback) {
    throw new Error('没有可用的壁纸数据')
  }

  if (settings.displayMode === 'manual' && settings.selectedDate) {
    const matched: WallpaperData | undefined = wallpapers.find(
      (item: WallpaperData) => item.key === settings.selectedDate,
    )

    if (matched) {
      return { current: matched, manualDateUnavailable: false }
    }

    return { current: fallback, manualDateUnavailable: true }
  }

  return { current: fallback, manualDateUnavailable: false }
}

/**
 * 一次加载出界面需要的全部状态
 * 只请求一次网络，日期列表与当前壁纸来自同一份数据
 */
export const loadWallpaperState = async (
  forceRefresh: boolean = false,
): Promise<WallpaperState> => {
  const settings: BingSettings = getCurrentSettings()
  const fetched = await fetchWallpaperData(forceRefresh)

  const wallpapers: WallpaperData[] = fetched.data.images.map((image: BingImage) =>
    mapImageToWallpaperData(image, settings.imageQuality),
  )

  const resolved = resolveWallpaper(wallpapers, settings)

  // 只同步 currentDisplayDate，绝不在手动模式下覆盖用户选择的日期
  if (settings.currentDisplayDate !== resolved.current.key) {
    saveSettings({ ...settings, currentDisplayDate: resolved.current.key })
  }

  return {
    wallpapers,
    current: resolved.current,
    settings: { ...settings, currentDisplayDate: resolved.current.key },
    sourceName: fetched.sourceName,
    fetchedAt: fetched.timestamp,
    fromCache: fetched.fromCache,
    staleCache: fetched.stale,
    manualDateUnavailable: resolved.manualDateUnavailable,
  }
}

// ── 设置写入 ────────────────────────────────────────────────

export const setDisplayMode = (
  displayMode: WallpaperDisplayMode,
): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    displayMode,
  }))
}

/**
 * 手动指定日期（key 为接口里的 startdate）
 */
export const setManualDate = (key: string): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    displayMode: 'manual',
    selectedDate: key,
    currentDisplayDate: key,
  }))
}

export const setImageQuality = (quality: string): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    imageQuality: quality,
  }))
}

export const setShowTitle = (value: boolean): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    showTitle: value,
  }))
}

export const setShowCopyright = (value: boolean): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    showCopyright: value,
  }))
}

export const setAutoRefresh = (value: boolean): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    autoRefresh: value,
  }))
}

export const setCacheExpireMinutes = (minutes: number): BingSettings => {
  return updateSettings((settings: BingSettings) => ({
    ...settings,
    cacheExpireMinutes: minutes,
  }))
}

// ── 刷新策略 ────────────────────────────────────────────────

/**
 * 获取今天 9:00 的时间戳
 */
const getTodayRefreshTimestamp = (): number => {
  const refreshDate: Date = new Date()
  refreshDate.setHours(9, 0, 0, 0)
  return refreshDate.getTime()
}

/**
 * 下次计划刷新的时间点（今天 9:00 未到就今天，否则明天）
 */
export const getNextDailyRefreshDate = (): Date => {
  const now: Date = new Date()
  const nextRefreshDate: Date = new Date(now)
  nextRefreshDate.setHours(9, 0, 0, 0)

  if (now.getTime() >= nextRefreshDate.getTime()) {
    nextRefreshDate.setDate(nextRefreshDate.getDate() + 1)
  }

  return nextRefreshDate
}

/**
 * 是否需要刷新：每天 9:00 之后，若今天还没成功拉过就刷新一次
 */
export const shouldRefresh = (): boolean => {
  const settings: BingSettings = getCurrentSettings()
  if (!settings.autoRefresh) return false

  const refreshTimestamp: number = getTodayRefreshTimestamp()
  if (Date.now() < refreshTimestamp) return false

  const cached: CacheEntry | null = readCacheEntry()
  if (!cached) return true

  return cached.timestamp < refreshTimestamp
}
