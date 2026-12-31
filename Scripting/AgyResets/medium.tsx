import {
  Canvas,
  GeometryReader,
  Rectangle,
  Text,
  VStack,
  ZStack,
} from "scripting"

import { formatLocalDate, formatRelativeTime } from "./data"
import type { ResetDashboard } from "./data"
import { buildHeatmapDays } from "./heatmap"
import { HEATMAP_WEEKS, INK, INK_SOLID, WEBSITE_URL, WIDGET_TITLE, YELLOW } from "./theme"
import { createHeatmapDrawer, PaperBackground, StatsRow } from "./ui"

/** 中号组件：左侧最近重置信息，右侧 26 周热力图，底部三栏统计。 */
function MediumWidgetContent({ dashboard }: { dashboard: ResetDashboard }) {
  const heatmapDays = buildHeatmapDays(dashboard.history)
  return (
    <GeometryReader widgetURL={WEBSITE_URL}>
      {/** 按实际容器高度分配各行，避免弹性布局累积空白或挤压内容。 */}
      {(proxy) => {
        const scale = proxy.size.height / 169
        const inset = 14 * scale
        const width = proxy.size.width - inset * 2
        const heatmapWidth = 184 * scale
        const heatmapHeight = 76 * scale
        const textWidth = width - heatmapWidth - 10 * scale
        return (
          <ZStack frame={{ width: proxy.size.width, height: proxy.size.height }}>
            <VStack alignment="leading" spacing={0} frame={{ width: textWidth, height: 96 * scale, alignment: "topLeading" }} position={{ x: inset + textWidth / 2, y: 60 * scale }}>
              <Text font={19 * scale} fontWeight="heavy" fontDesign="rounded" foregroundStyle={INK} lineLimit={1} minScaleFactor={0.7} frame={{ width: textWidth, height: 23 * scale, alignment: "leading" }}>{WIDGET_TITLE}</Text>
              <Text font={11 * scale} fontWeight="bold" foregroundStyle={INK_SOLID} lineLimit={1} frame={{ width: 76 * scale, height: 19 * scale }} background={{ style: YELLOW, shape: { type: "capsule", style: "continuous" } }}>最近重置</Text>
              <Text font={36 * scale} fontWeight="heavy" fontDesign="rounded" monospacedDigit foregroundStyle={INK} lineLimit={1} minScaleFactor={0.6} frame={{ width: textWidth, height: 39 * scale, alignment: "leading" }}>{formatRelativeTime(dashboard.latest.announced_at)}</Text>
              <Text font={11 * scale} fontWeight="semibold" foregroundStyle={INK} lineLimit={1} minScaleFactor={0.7} frame={{ width: textWidth, height: 15 * scale, alignment: "leading" }}>{formatLocalDate(dashboard.latest.announced_at)}</Text>
            </VStack>
            <VStack alignment="leading" spacing={3 * scale} frame={{ width: heatmapWidth, height: 96 * scale }} position={{ x: proxy.size.width - inset - heatmapWidth / 2, y: 60 * scale }}>
              <Text font={11 * scale} fontWeight="heavy" fontDesign="rounded" foregroundStyle={INK} frame={{ width: heatmapWidth, alignment: "trailing" }}>{HEATMAP_WEEKS} 周记录</Text>
              <Canvas draw={createHeatmapDrawer(heatmapDays, 1, 1.5)} opaque={false} frame={{ width: heatmapWidth, height: heatmapHeight }} />
            </VStack>
            <Rectangle fill={INK} frame={{ width, height: 1.5 * scale }} position={{ x: proxy.size.width / 2, y: 113 * scale }} />
            <VStack spacing={0} frame={{ width, height: 38 * scale }} position={{ x: proxy.size.width / 2, y: 139 * scale }}>
              <StatsRow dashboard={dashboard} compact />
            </VStack>
          </ZStack>
        )
      }}
    </GeometryReader>
  )
}

/** 中号组件入口。 */
export function MediumWidget({ dashboard }: { dashboard: ResetDashboard }) {
  return (
    <ZStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }}>
      <PaperBackground />
      <MediumWidgetContent dashboard={dashboard} />
    </ZStack>
  )
}
