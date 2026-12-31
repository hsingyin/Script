import { toPacificDateKey, todayPacificDate } from "./data"
import type { ResetKind, ResetRecord } from "./data"
import { DAY_IN_MS, HEATMAP_WEEKS } from "./theme"

export type HeatmapDay = {
  /** 太平洋时间日期键（YYYY-MM-DD）。 */
  dateKey: string
  /** 当天最后一次重置的类型，没有记录时为 null。 */
  resetKind: ResetKind | null
  /** 当天重置次数，用于标记同日多次重置。 */
  resetCount: number
  /** 该日期晚于今天，渲染为空格子。 */
  isFuture: boolean
}

type DayAggregate = {
  kind: ResetKind
  announcedAt: number
  count: number
}

/**
 * 构建以周一为首、截止到当前太平洋周的热力图日期序列。
 * 同一天多次重置时按 announced_at 取最后一次的类型，避免结果依赖接口返回顺序。
 */
export function buildHeatmapDays(records: ResetRecord[], weeks: number = HEATMAP_WEEKS): HeatmapDay[] {
  const aggregates = new Map<string, DayAggregate>()

  for (const record of records) {
    const announcedAt = Date.parse(record.announced_at)
    if (Number.isNaN(announcedAt)) continue
    const dateKey = toPacificDateKey(new Date(announcedAt))
    const existing = aggregates.get(dateKey)
    if (existing === undefined) {
      aggregates.set(dateKey, { kind: record.kind, announcedAt, count: 1 })
      continue
    }
    const isLatest = announcedAt >= existing.announcedAt
    aggregates.set(dateKey, {
      kind: isLatest ? record.kind : existing.kind,
      announcedAt: isLatest ? announcedAt : existing.announcedAt,
      count: existing.count + 1,
    })
  }

  const utcToday = todayPacificDate()
  const mondayOffset = (utcToday.getUTCDay() + 6) % 7
  const currentMonday = new Date(utcToday.getTime() - mondayOffset * DAY_IN_MS)
  const firstMonday = new Date(currentMonday.getTime() - (weeks - 1) * 7 * DAY_IN_MS)

  const days: HeatmapDay[] = []
  for (let week = 0; week < weeks; week += 1) {
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = new Date(firstMonday.getTime() + (week * 7 + weekday) * DAY_IN_MS)
      const dateKey = date.toISOString().slice(0, 10)
      const aggregate = aggregates.get(dateKey)
      days.push({
        dateKey,
        resetKind: aggregate?.kind ?? null,
        resetCount: aggregate?.count ?? 0,
        isFuture: date.getTime() > utcToday.getTime(),
      })
    }
  }
  return days
}
