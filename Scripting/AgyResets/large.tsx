import {
  Canvas,
  GeometryReader,
  HStack,
  Rectangle,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "scripting"

import { formatLocalDate, formatRelativeTime, formatUpdatedAt } from "./data"
import type { ResetDashboard } from "./data"
import { buildHeatmapDays } from "./heatmap"
import { HEATMAP_WEEKS, INK, INK_SOLID, MUTED_INK, WEBSITE_URL, WIDGET_TITLE, YELLOW } from "./theme"
import { createHeatmapDrawer, drawResetIcon, PaperBackground, StatsRow } from "./ui"

/** 大号组件：完整 26 周热力图 + 三栏统计。 */
function LargeWidgetContent({ dashboard }: { dashboard: ResetDashboard }) {
  const heatmapDays = buildHeatmapDays(dashboard.history)
  return (
    <GeometryReader widgetURL={WEBSITE_URL}>
      {/** 根据实际尺寸划分区域，热力图与统计栏始终留在安全边距内。 */}
      {(proxy) => {
        const scale = Math.min(proxy.size.width / 360, proxy.size.height / 360)
        const inset = 18 * scale
        const width = proxy.size.width - inset * 2
        const iconSize = 108 * scale
        const textWidth = width - iconSize - 8 * scale
        const statsHeight = 54 * scale
        const statsTop = proxy.size.height - inset - statsHeight
        const dividerY = statsTop - 10 * scale
        const gridTop = 198 * scale
        const gridHeight = Math.max(0, dividerY - 10 * scale - gridTop)
        return (
          <ZStack frame={{ width: proxy.size.width, height: proxy.size.height }}>
            <VStack alignment="leading" spacing={3 * scale} frame={{ width: textWidth, height: 132 * scale, alignment: "topLeading" }} position={{ x: inset + textWidth / 2, y: inset + 66 * scale }}>
              <Text font={21 * scale} fontWeight="heavy" fontDesign="rounded" foregroundStyle={INK} lineLimit={1} minScaleFactor={0.7} frame={{ width: textWidth, height: 26 * scale, alignment: "leading" }}>{WIDGET_TITLE}</Text>
              <Text font={12 * scale} fontWeight="bold" foregroundStyle={INK_SOLID} lineLimit={1} frame={{ width: 82 * scale, height: 23 * scale }} background={{ style: YELLOW, shape: { type: "capsule", style: "continuous" } }}>最近重置</Text>
              <Text font={43 * scale} fontWeight="heavy" fontDesign="rounded" monospacedDigit foregroundStyle={INK} lineLimit={1} minScaleFactor={0.6} frame={{ width: textWidth, height: 54 * scale, alignment: "leading" }}>{formatRelativeTime(dashboard.latest.announced_at)}</Text>
              <Text font={13 * scale} fontWeight="semibold" foregroundStyle={INK} lineLimit={1} minScaleFactor={0.7} frame={{ width: textWidth, height: 20 * scale, alignment: "leading" }}>{formatLocalDate(dashboard.latest.announced_at)}</Text>
            </VStack>
            <Canvas draw={drawResetIcon} opaque={false} frame={{ width: iconSize, height: iconSize }} position={{ x: proxy.size.width - inset - iconSize / 2, y: inset + iconSize / 2 }} />
            <Rectangle fill={INK} frame={{ width, height: 1.7 * scale }} position={{ x: proxy.size.width / 2, y: 160 * scale }} />
            <HStack spacing={8} frame={{ width, height: 24 * scale }} position={{ x: proxy.size.width / 2, y: 180 * scale }}>
              <Text font={16 * scale} fontWeight="heavy" fontDesign="rounded" foregroundStyle={INK}>{HEATMAP_WEEKS} 周记录</Text>
              <Spacer />
              <Text font={10 * scale} fontWeight="semibold" foregroundStyle={MUTED_INK} lineLimit={1}>{formatUpdatedAt(dashboard.generatedAt)}</Text>
            </HStack>
            <Canvas draw={createHeatmapDrawer(heatmapDays, 2, 2.4)} opaque={false} frame={{ width, height: gridHeight }} position={{ x: proxy.size.width / 2, y: gridTop + gridHeight / 2 }} />
            <Rectangle fill={INK} frame={{ width, height: 1.7 * scale }} position={{ x: proxy.size.width / 2, y: dividerY }} />
            <VStack spacing={0} frame={{ width, height: statsHeight }} position={{ x: proxy.size.width / 2, y: statsTop + statsHeight / 2 }}>
              <StatsRow dashboard={dashboard} />
            </VStack>
          </ZStack>
        )
      }}
    </GeometryReader>
  )
}

/** 大号组件入口。 */
export function LargeWidget({ dashboard }: { dashboard: ResetDashboard }) {
  return (
    <ZStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }}>
      <PaperBackground />
      <LargeWidgetContent dashboard={dashboard} />
    </ZStack>
  )
}
