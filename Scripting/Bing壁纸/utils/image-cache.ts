import { fetch } from 'scripting'

/**
 * 图片缓存
 * - 索引（url -> 本地文件）单独存一个 key，不再和设置混在一起
 * - 文件名使用双 32 位 FNV-1a，避免旧版单个 32 位 hash 撞名覆盖别人
 * - 索引按 url 维护，同时在拿到最新 8 张图后做一次裁剪，避免无限增长
 */

// 新版索引
const CACHE_INDEX_KEY = 'BingWallpaper.ImageCache.v2'
// 旧版索引（UnifiedStorage 存成一个大对象，键名还是别的项目遗留的）
const LEGACY_CACHE_INDEX_KEY = 'ScriptPie.ImageCache'

const CACHE_DIRECTORY = FileManager.appGroupDocumentsDirectory + '/ImageCache'

const MAX_CACHE_SIZE = 50 * 1024 * 1024
const CLEANUP_THRESHOLD = 0.8
const MAX_ENTRIES = 16
const DOWNLOAD_TIMEOUT_MS = 15000

type ImageCacheEntry = {
  url: string
  localPath: string
  cachedAt: number
  fileSize: number
}

type ImageCacheIndex = Record<string, ImageCacheEntry>

type CacheStats = {
  totalFiles: number
  totalSize: number
  oldestCache: number
  newestCache: number
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} 超时`))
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
 * 双 32 位 FNV-1a，拼成 64 位十六进制串
 * 旧版只用了一个 32 位 Java 风格 hash，不同 URL 撞名时会互相覆盖文件
 */
const hashUrl = (url: string): string => {
  let first = 0x811c9dc5
  let second = 0xc2b2ae35

  for (let index = 0; index < url.length; index++) {
    const code = url.charCodeAt(index)
    first = Math.imul(first ^ code, 0x01000193)
    second = Math.imul(second ^ code, 0x85ebca6b)
  }

  const left = (first >>> 0).toString(16).padStart(8, '0')
  const right = (second >>> 0).toString(16).padStart(8, '0')

  return left + right
}

/**
 * 从 URL 里提取图片扩展名，Bing 的链接带 &pid=hp 之类参数
 */
const extractExtension = (url: string): string => {
  const match: RegExpMatchArray | null = url
    .toLowerCase()
    .match(/\.(jpg|jpeg|png|webp|gif)(?:[?#&]|$)/)

  return match ? match[1] : 'jpg'
}

export class ImageCacheManager {
  private static initialized: boolean = false
  private static legacyMigrated: boolean = false

  /**
   * 初始化：建目录 + 迁移旧缓存
   */
  private static async init(): Promise<void> {
    if (this.initialized) return

    try {
      await FileManager.createDirectory(CACHE_DIRECTORY, true)
    } catch (error: unknown) {
      console.error('创建缓存目录失败:', error)
    }

    this.initialized = true
  }

  /**
   * 旧版把索引塞在一个大对象里，键名也还是别的项目遗留的。
   * 迁移一次：删掉旧文件与旧键，避免新目录里残留无人引用的图片。
   */
  private static async migrateLegacyCache(): Promise<void> {
    if (this.legacyMigrated) return
    this.legacyMigrated = true

    let legacy: { imageMetadata?: Record<string, { localPath: string }> } | null = null

    try {
      legacy = Storage.get<{ imageMetadata?: Record<string, { localPath: string }> }>(
        LEGACY_CACHE_INDEX_KEY,
      )
    } catch (error: unknown) {
      console.error('读取旧版缓存索引失败:', error)
    }

    if (!legacy) return

    const items = Object.values(legacy.imageMetadata || {})
    for (const item of items) {
      if (!item || !item.localPath) continue
      try {
        await FileManager.remove(item.localPath)
      } catch {
        // 文件可能已经不存在，忽略
      }
    }

    Storage.remove(LEGACY_CACHE_INDEX_KEY)
    console.log('[ImageCache] 已清理旧版缓存文件:', items.length)
  }

  private static readIndex(): ImageCacheIndex {
    try {
      return Storage.get<ImageCacheIndex>(CACHE_INDEX_KEY) || {}
    } catch (error: unknown) {
      console.error('读取图片缓存索引失败:', error)
      return {}
    }
  }

  private static writeIndex(index: ImageCacheIndex): void {
    try {
      Storage.set(CACHE_INDEX_KEY, index)
    } catch (error: unknown) {
      console.error('保存图片缓存索引失败:', error)
    }
  }

  private static fileNameFor(url: string): string {
    return `${hashUrl(url)}.${extractExtension(url)}`
  }

  private static totalSize(index: ImageCacheIndex): number {
    return Object.values(index).reduce(
      (total: number, item: ImageCacheEntry) => total + (item.fileSize || 0),
      0,
    )
  }

  /**
   * 下载并写入本地文件
   */
  private static async download(
    url: string,
    localPath: string,
    timeoutMs: number = DOWNLOAD_TIMEOUT_MS,
  ): Promise<ImageCacheEntry | null> {
    try {
      const response = await withTimeout(fetch(url), timeoutMs, '图片下载')

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const buffer = await response.arrayBuffer()
      const bytes = new Uint8Array(buffer)

      // 太小的响应多半是错误页，不要写进缓存
      if (bytes.length < 1024) {
        throw new Error('响应内容过小，可能是错误页')
      }

      await FileManager.writeAsBytes(localPath, bytes)
      const stat = await FileManager.stat(localPath)

      return {
        url,
        localPath,
        cachedAt: Date.now(),
        fileSize: stat.size,
      }
    } catch (error: unknown) {
      console.error('下载图片失败:', error)
      return null
    }
  }

  /**
   * 超出容量时按时间从旧到新删除
   */
  private static async enforceSizeLimit(): Promise<void> {
    const index = this.readIndex()
    const size = this.totalSize(index)

    if (size <= MAX_CACHE_SIZE * CLEANUP_THRESHOLD && Object.keys(index).length <= MAX_ENTRIES) {
      return
    }

    const targetSize = MAX_CACHE_SIZE * 0.5
    const sorted = Object.entries(index).sort(
      ([, a], [, b]) => a.cachedAt - b.cachedAt,
    )

    let currentSize = size
    let currentCount = sorted.length
    const nextIndex: ImageCacheIndex = { ...index }

    for (const [key, item] of sorted) {
      if (currentSize <= targetSize && currentCount <= MAX_ENTRIES) break

      try {
        await FileManager.remove(item.localPath)
      } catch (error: unknown) {
        console.error('删除缓存文件失败:', error)
      }

      delete nextIndex[key]
      currentSize -= item.fileSize || 0
      currentCount -= 1
    }

    this.writeIndex(nextIndex)
  }

  /**
   * 只保留当前会用到的图片，其余清掉
   * 在拿到最新壁纸列表后调用，避免元数据与磁盘无限累积
   */
  static async trimToUrls(urls: string[]): Promise<void> {
    if (urls.length === 0) return

    try {
      const keep: Set<string> = new Set(urls)
      const index = this.readIndex()
      const nextIndex: ImageCacheIndex = {}
      let changed = false

      for (const [key, item] of Object.entries(index)) {
        if (!keep.has(item.url)) {
          changed = true
          try {
            await FileManager.remove(item.localPath)
          } catch {
            // 文件不存在时忽略
          }
          continue
        }

        nextIndex[key] = item
      }

      if (changed) {
        this.writeIndex(nextIndex)
      }
    } catch (error: unknown) {
      console.error('裁剪图片缓存失败:', error)
    }
  }

  /**
   * 同步取已有缓存路径，未命中立即返回 null（不联网、不等待）
   * 界面首帧用它，图片缓存放到后台做
   */
  static getExistingPath(url: string): string | null {
    if (!url) return null

    try {
      const item = this.readIndex()[url]
      if (!item) return null
      if (FileManager.existsSync(item.localPath)) return item.localPath
      return null
    } catch (error: unknown) {
      console.error('读取缓存路径失败:', error)
      return null
    }
  }

  /**
   * 取缓存路径，未命中则下载
   */
  static async getCachedImagePath(
    url: string,
    timeoutMs: number = DOWNLOAD_TIMEOUT_MS,
  ): Promise<string | null> {
    if (!url) return null

    try {
      await this.init()
      await this.migrateLegacyCache()

      const index = this.readIndex()
      const cached = index[url]

      // 命中且文件还在：只校验这一条，不再全量 stat
      if (cached && (await FileManager.exists(cached.localPath))) {
        return cached.localPath
      }

      if (cached) {
        delete index[url]
        this.writeIndex(index)
      }

      await this.enforceSizeLimit()

      const localPath = CACHE_DIRECTORY + '/' + this.fileNameFor(url)
      const entry = await this.download(url, localPath, timeoutMs)

      if (!entry) return null

      // 重新读一次索引，避免覆盖下载期间写入的其他条目
      const nextIndex = this.readIndex()
      nextIndex[url] = entry
      this.writeIndex(nextIndex)

      return localPath
    } catch (error: unknown) {
      console.error('获取缓存图片失败:', error)
      return null
    }
  }

  /**
   * 清空所有图片缓存
   */
  static async clearAllCache(): Promise<void> {
    try {
      const index = this.readIndex()

      for (const item of Object.values(index)) {
        try {
          await FileManager.remove(item.localPath)
        } catch (error: unknown) {
          console.error('删除缓存文件失败:', error)
        }
      }

      // 索引里可能已经丢了条目（历史遗留/下载中断），直接清空整个目录
      try {
        const files: string[] = await FileManager.readDirectory(CACHE_DIRECTORY)
        for (const file of files) {
          try {
            await FileManager.remove(file)
          } catch (error: unknown) {
            console.error('删除缓存文件失败:', error)
          }
        }
      } catch (error: unknown) {
        console.error('读取缓存目录失败:', error)
      }

      this.writeIndex({})
      console.log('已清空所有图片缓存')
    } catch (error: unknown) {
      console.error('清空缓存失败:', error)
    }
  }

  /**
   * 缓存统计
   */
  static async getCacheStats(): Promise<CacheStats> {
    try {
      const index = this.readIndex()
      const items = Object.values(index)

      if (items.length === 0) {
        return { totalFiles: 0, totalSize: 0, oldestCache: 0, newestCache: 0 }
      }

      const cacheTimes = items.map((item: ImageCacheEntry) => item.cachedAt)

      return {
        totalFiles: items.length,
        totalSize: this.totalSize(index),
        oldestCache: Math.min(...cacheTimes),
        newestCache: Math.max(...cacheTimes),
      }
    } catch (error: unknown) {
      console.error('获取缓存统计失败:', error)
      return { totalFiles: 0, totalSize: 0, oldestCache: 0, newestCache: 0 }
    }
  }
}
