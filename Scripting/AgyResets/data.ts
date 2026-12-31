import { fetch } from "scripting"

import { DAY_IN_MS } from "./theme"

export type ResetKind = "weekly" | "rate_limit" | "unspecified"

export type ResetSource = {
  type: "x_post"
  author: string
  url?: string
}

export type ResetRecord = {
  id: string
  announced_at: string
  kind: ResetKind
  models: string[]
  plans: string[]
  trigger: string
  limit_change: string | null
  note: string | null
  text: string
  source: ResetSource
}

/** 接口保留的「预告重置」结构，当前 UI 未展示。 */
export type ScheduledReset = {
  id: string
  status: "scheduled"
  announced_at: string
  text: string
}

/** 接口保留的「重置预告级别」结构，当前 UI 未展示。 */
export type ResetWatch = {
  level: "elevated" | "strong"
  reason: string
  expires_at: string
  text: string
}

type ResetStats = {
  total: number
  last_reset_at: string | null
  days_since_last: number | null
  avg_interval_days: number | null
  median_interval_days: number | null
  longest_gap_days: number | null
}

type ResetStatusResponse = {
  data: {
    latest_reset: ResetRecord | null
    scheduled_reset: ScheduledReset | null
    active_watch: ResetWatch | null
    stats: ResetStats
  }
  meta: {
    api_version: string
    generated_at: string
  }
}

type ResetListResponse = {
  data: ResetRecord[]
  pagination: {
    has_more: boolean
    next_cursor: string | null
  }
  meta: {
    api_version: string
    generated_at: string
  }
}

export type ResetDashboard = {
  latest: ResetRecord
  total: number
  averageDays: number
  longestDays: number
  history: ResetRecord[]
  generatedAt: Date
}

const API_BASE_URL = "https://agyresets.com/api/v1"
/** 单次请求超时（秒），避免小组件刷新被挂起。 */
const REQUEST_TIMEOUT_SECONDS = 10
/** 历史接口最多翻页数，防止异常分页导致无限循环。 */
const MAX_HISTORY_PAGES = 20
const PACIFIC_TIME_ZONE = "America/Los_Angeles"
const pacificDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: PACIFIC_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** 按 AGY Resets 约定的太平洋时间返回日期键（YYYY-MM-DD）。 */
export function toPacificDateKey(date: Date): string {
  return pacificDateFormatter.format(date)
}

/** 返回以太平洋日期表示的今天（UTC 零点假日期），作为日历网格基准。 */
export function todayPacificDate(): Date {
  const [year, month, day] = toPacificDateKey(new Date()).split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

/** 按 AGY Resets 的时间单位与四舍五入规则生成中文相对时间。 */
export function formatRelativeTime(value: string, now = Date.now()): string {
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) throw new Error("重置时间格式无效")

  const deltaSeconds = Math.round((timestamp - now) / 1000)
  const absoluteSeconds = Math.abs(deltaSeconds)
  if (absoluteSeconds < 45) return "刚刚"

  const units = [
    { seconds: 31536000, label: "年" },
    { seconds: 2592000, label: "个月" },
    { seconds: 604800, label: "周" },
    { seconds: 86400, label: "天" },
    { seconds: 3600, label: "小时" },
  ]

  for (const unit of units) {
    if (absoluteSeconds >= unit.seconds) {
      const amount = Math.abs(Math.round(deltaSeconds / unit.seconds))
      return `${amount}${unit.label}${deltaSeconds < 0 ? "前" : "后"}`
    }
  }

  const minutes = Math.abs(Math.round(deltaSeconds / 60))
  return `${minutes}分钟${deltaSeconds < 0 ? "前" : "后"}`
}

/** 按设备本地时区格式化接口时间戳。 */
export function formatLocalDate(value: string): string {
  const date = new Date(value)
  const dateText = new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric" }).format(date)
  const timeText = new Intl.DateTimeFormat("zh-CN", { hour: "numeric", minute: "2-digit", hour12: true }).format(date)
  return `${dateText} · ${timeText}`
}

/** 把接口生成时间格式化为紧凑的新鲜度标签。 */
export function formatUpdatedAt(date: Date): string {
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000))
  if (minutes === 0) return "刚刚更新"
  if (minutes < 60) return `${minutes}分钟前更新`
  return `${Math.floor(minutes / 60)}小时前更新`
}

/** 计算相邻重置记录之间的最长间隔，作为接口缺失时的兜底。 */
export function calculateLongestInterval(records: ResetRecord[]): number {
  const timestamps = records
    .map((record) => new Date(record.announced_at).getTime())
    .sort((left, right) => left - right)
  let longest = 0
  for (let index = 1; index < timestamps.length; index += 1) {
    longest = Math.max(longest, (timestamps[index] - timestamps[index - 1]) / DAY_IN_MS)
  }
  return longest
}

/** 拉取全部历史重置记录，用于绘制完整热力图。 */
export async function fetchAllResets(): Promise<ResetRecord[]> {
  const records: ResetRecord[] = []
  let cursor: string | null = null
  let hasMore = true
  let page = 0

  while (hasMore) {
    if (page >= MAX_HISTORY_PAGES) throw new Error(`历史接口翻页超过 ${MAX_HISTORY_PAGES} 页`)
    const query = cursor === null ? "?limit=100" : `?limit=100&cursor=${encodeURIComponent(cursor)}`
    const response = await fetch(`${API_BASE_URL}/resets${query}`, {
      headers: { Accept: "application/json" },
      timeout: REQUEST_TIMEOUT_SECONDS,
    })
    if (!response.ok) throw new Error(`历史接口返回 ${response.status}`)

    const body = await response.json() as ResetListResponse
    records.push(...body.data)
    hasMore = body.pagination.has_more
    cursor = body.pagination.next_cursor
    page += 1
    if (hasMore && cursor === null) throw new Error("历史接口缺少下一页游标")
  }

  return records
}

/** 从 AGY Resets 公开接口加载状态与历史记录。 */
export async function fetchDashboard(): Promise<ResetDashboard> {
  const [statusResponse, history] = await Promise.all([
    fetch(`${API_BASE_URL}/status`, {
      headers: { Accept: "application/json" },
      timeout: REQUEST_TIMEOUT_SECONDS,
    }),
    fetchAllResets(),
  ])
  if (!statusResponse.ok) throw new Error(`状态接口返回 ${statusResponse.status}`)

  const response = await statusResponse.json() as ResetStatusResponse
  const latest = response.data.latest_reset
  const stats = response.data.stats
  if (latest === null) throw new Error("状态接口没有最新重置记录")
  if (stats.avg_interval_days === null) throw new Error("状态接口没有平均间隔")

  return {
    latest,
    total: stats.total,
    averageDays: stats.avg_interval_days,
    longestDays: stats.longest_gap_days ?? calculateLongestInterval(history),
    history,
    generatedAt: new Date(response.meta.generated_at),
  }
}
