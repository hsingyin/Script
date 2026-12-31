import {
  Canvas,
  HStack,
  Rectangle,
  Text,
  VStack,
} from "scripting"
import type {
  CanvasRenderingContext,
  CanvasSize,
  ShapeStyle,
} from "scripting"

import type { HeatmapDay } from "./heatmap"
import type { ResetDashboard, ResetKind } from "./data"
import {
  ACCENT,
  DOT_COLOR,
  EMPTY_CELL,
  INK,
  INK_SOLID,
  paperStyle,
  PEACH,
  PINK,
  SKY,
  YELLOW,
} from "./theme"

/** 按重置类型返回热力图配色。 */
export function resetKindColor(kind: ResetKind | null): string {
  if (kind === "weekly") return ACCENT
  if (kind === "rate_limit") return PEACH
  if (kind === "unspecified") return PINK
  return EMPTY_CELL
}

/** 绘制所有尺寸共用的背景点阵纹理。 */
export function drawDotPattern(context: CanvasRenderingContext, size: CanvasSize): void {
  context.fillStyle = DOT_COLOR
  for (let y = 8; y < size.height; y += 12) {
    for (let x = 8; x < size.width; x += 12) {
      context.beginPath()
      context.arc(x, y, 0.75, 0, Math.PI * 2)
      context.fill()
    }
  }
}

/** 奶油纸张底 + 点阵纹理。 */
export function PaperBackground() {
  return (
    <VStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }} widgetBackground={{ style: paperStyle(), shape: { type: "rect", cornerRadius: 24, style: "continuous" } }}>
      <Canvas draw={drawDotPattern} opaque={false} frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }} />
    </VStack>
  )
}

/** 绘制带墨线描边的强调色重置符号。 */
export function drawResetIcon(context: CanvasRenderingContext, size: CanvasSize): void {
  const centerX = size.width * 0.48
  const centerY = size.height * 0.56
  const radius = Math.min(size.width, size.height) * 0.28
  const startAngle = -0.35
  const endAngle = Math.PI * 1.72

  context.lineCap = "round"
  context.lineJoin = "round"
  context.strokeStyle = INK_SOLID
  context.lineWidth = Math.max(9, radius * 0.34)
  context.beginPath()
  context.arc(centerX, centerY, radius, startAngle, endAngle)
  context.stroke()

  context.strokeStyle = ACCENT
  context.lineWidth = Math.max(5, radius * 0.20)
  context.beginPath()
  context.arc(centerX, centerY, radius, startAngle, endAngle)
  context.stroke()

  const tipX = centerX + radius * Math.cos(startAngle)
  const tipY = centerY + radius * Math.sin(startAngle)
  context.fillStyle = INK_SOLID
  context.beginPath()
  context.moveTo(tipX + radius * 0.34, tipY - radius * 0.03)
  context.lineTo(tipX - radius * 0.13, tipY - radius * 0.42)
  context.lineTo(tipX - radius * 0.16, tipY + radius * 0.33)
  context.closePath()
  context.fill()

  context.fillStyle = ACCENT
  context.beginPath()
  context.moveTo(tipX + radius * 0.20, tipY - radius * 0.03)
  context.lineTo(tipX - radius * 0.08, tipY - radius * 0.27)
  context.lineTo(tipX - radius * 0.10, tipY + radius * 0.21)
  context.closePath()
  context.fill()

  context.strokeStyle = INK_SOLID
  context.lineWidth = Math.max(5, radius * 0.12)
  context.beginPath()
  context.moveTo(size.width * 0.78, size.height * 0.19)
  context.lineTo(size.width * 0.88, size.height * 0.10)
  context.moveTo(size.width * 0.70, size.height * 0.14)
  context.lineTo(size.width * 0.74, size.height * 0.02)
  context.stroke()
}

/** 按指定边长渲染手绘风格重置图标。 */
export function ResetIcon({ size }: { size: number }) {
  return <Canvas draw={drawResetIcon} opaque={false} frame={{ width: size, height: size }} />
}

/** 「最近重置」黄色标签。 */
export function LatestBadge({ compact }: { compact?: boolean }) {
  return (
    <Text font={compact ? 10 : 12} fontWeight="bold" foregroundStyle={INK_SOLID} lineLimit={1} padding={{ top: compact ? 2 : 3, leading: compact ? 9 : 12, bottom: compact ? 2 : 3, trailing: compact ? 9 : 12 }} widgetBackground={{ style: YELLOW, shape: { type: "capsule", style: "continuous" } }}>
      最近重置
    </Text>
  )
}

/** 以当前填充色绘制一个圆角热力图格子。 */
export function drawRoundedCell(context: CanvasRenderingContext, x: number, y: number, width: number, height: number, radius: number): void {
  const right = x + width
  const bottom = y + height
  context.beginPath()
  context.moveTo(x + radius, y)
  context.lineTo(right - radius, y)
  context.quadraticCurveTo(right, y, right, y + radius)
  context.lineTo(right, bottom - radius)
  context.quadraticCurveTo(right, bottom, right - radius, bottom)
  context.lineTo(x + radius, bottom)
  context.quadraticCurveTo(x, bottom, x, bottom - radius)
  context.lineTo(x, y + radius)
  context.quadraticCurveTo(x, y, x + radius, y)
  context.closePath()
  context.fill()
}

/**
 * 创建热力图绘制函数。列为一周、行为周一至周日；
 * 同一天发生多次重置的日期会额外画一个墨点作为标记。
 */
export function createHeatmapDrawer(days: HeatmapDay[], gap: number, radius: number): (context: CanvasRenderingContext, size: CanvasSize) => void {
  const weeks = Math.ceil(days.length / 7)

  return function drawHeatmap(context: CanvasRenderingContext, size: CanvasSize): void {
    const cellWidth = (size.width - gap * (weeks - 1)) / weeks
    const cellHeight = (size.height - gap * 6) / 7

    for (let week = 0; week < weeks; week += 1) {
      for (let weekday = 0; weekday < 7; weekday += 1) {
        const day = days[week * 7 + weekday]
        if (day === undefined) continue
        if (day.isFuture) continue

        const x = week * (cellWidth + gap)
        const y = weekday * (cellHeight + gap)
        context.fillStyle = resetKindColor(day.resetKind)
        drawRoundedCell(context, x, y, cellWidth, cellHeight, radius)

        if (day.resetCount > 1) {
          context.fillStyle = INK_SOLID
          context.beginPath()
          context.arc(x + cellWidth / 2, y + cellHeight / 2, Math.min(cellWidth, cellHeight) * 0.2, 0, Math.PI * 2)
          context.fill()
        }
      }
    }
  }
}

/** 单个彩色统计卡片。 */
export function StatTile({ label, value, color, compact }: { label: string; value: string; color: ShapeStyle; compact?: boolean }) {
  return (
    <VStack alignment="leading" spacing={compact ? 1 : 3} frame={{ minWidth: 0, maxWidth: Infinity, alignment: "leading" }}>
      <Text font={compact ? 9 : 11} fontWeight="semibold" foregroundStyle={INK}>{label}</Text>
      <Text font={compact ? 15 : 20} fontWeight="heavy" fontDesign="rounded" monospacedDigit foregroundStyle={INK_SOLID} lineLimit={1} minScaleFactor={0.65} frame={{ minWidth: 0, maxWidth: Infinity, alignment: "center" }} padding={{ top: compact ? 2 : 3, leading: 5, bottom: compact ? 2 : 3, trailing: 5 }} widgetBackground={{ style: color, shape: { type: "rect", cornerRadius: compact ? 7 : 9, style: "continuous" } }}>
        {value}
      </Text>
    </VStack>
  )
}

/** 重置次数 / 平均间隔 / 最长间隔三栏统计。 */
export function StatsRow({ dashboard, compact }: { dashboard: ResetDashboard; compact?: boolean }) {
  return (
    <HStack alignment="bottom" spacing={compact ? 7 : 9} frame={{ minWidth: 0, maxWidth: Infinity, alignment: "leading" }}>
      <StatTile label="重置" value={`${dashboard.total}次`} color={SKY} compact={compact} />
      <Rectangle fill={INK} frame={{ width: 1.5, height: compact ? 34 : 50 }} />
      <StatTile label="平均" value={`${dashboard.averageDays.toFixed(1)}天`} color={PINK} compact={compact} />
      <Rectangle fill={INK} frame={{ width: 1.5, height: compact ? 34 : 50 }} />
      <StatTile label="最长" value={`${dashboard.longestDays.toFixed(1)}天`} color={YELLOW} compact={compact} />
    </HStack>
  )
}
