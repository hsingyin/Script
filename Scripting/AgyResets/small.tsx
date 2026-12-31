import {
  Text,
  VStack,
  ZStack,
} from "scripting"

import { formatRelativeTime } from "./data"
import type { ResetDashboard } from "./data"
import { INK, WEBSITE_URL, WIDGET_TITLE } from "./theme"
import { LatestBadge, PaperBackground, ResetIcon } from "./ui"

/** 小号组件：标题 + 「最近重置」标签 + 相对时间大字。 */
function SmallWidgetContent({ dashboard }: { dashboard: ResetDashboard }) {
  return (
    <VStack alignment="leading" spacing={5} padding={{ top: 11, leading: 11, bottom: 10, trailing: 11 }} frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity, alignment: "topLeading" }} widgetURL={WEBSITE_URL}>
      <Text font={17} fontWeight="heavy" fontDesign="rounded" foregroundStyle={INK} lineLimit={1} minScaleFactor={0.85}>{WIDGET_TITLE}</Text>
      <ZStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }}>
        <VStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity, alignment: "topLeading" }}>
          <LatestBadge compact />
        </VStack>
        <VStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity, alignment: "topTrailing" }}>
          <ResetIcon size={54} />
        </VStack>
        <VStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity, alignment: "bottomLeading" }}>
          <Text font={38} fontWeight="heavy" fontDesign="rounded" monospacedDigit foregroundStyle={INK} lineLimit={1} minScaleFactor={0.68}>{formatRelativeTime(dashboard.latest.announced_at)}</Text>
        </VStack>
      </ZStack>
    </VStack>
  )
}

/** 小号组件入口。 */
export function SmallWidget({ dashboard }: { dashboard: ResetDashboard }) {
  return (
    <ZStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }}>
      <PaperBackground />
      <SmallWidgetContent dashboard={dashboard} />
    </ZStack>
  )
}
