import {
  Image,
  Text,
  VStack,
  Widget,
  ZStack,
} from "scripting"
import type { WidgetReloadPolicy } from "scripting"

import { fetchDashboard } from "./data"
import type { ResetDashboard } from "./data"
import { LargeWidget } from "./large"
import { MediumWidget } from "./medium"
import { SmallWidget } from "./small"
import { ACCENT, INK, MUTED_INK, REFRESH_INTERVAL_MINUTES, WEBSITE_URL } from "./theme"
import { PaperBackground } from "./ui"

/** 按当前 WidgetKit 尺寸选择布局。 */
function DashboardWidget({ dashboard }: { dashboard: ResetDashboard }) {
  if (Widget.family === "systemLarge") return <LargeWidget dashboard={dashboard} />
  if (Widget.family === "systemMedium") return <MediumWidget dashboard={dashboard} />
  return <SmallWidget dashboard={dashboard} />
}

/** 接口异常时的兜底界面，不编造缺失数据。 */
function ErrorWidget({ message }: { message: string }) {
  return (
    <VStack alignment="center" spacing={10} padding={16} frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }} widgetURL={WEBSITE_URL}>
      <Image systemName="arrow.clockwise.circle.fill" font={34} fontWeight="bold" foregroundStyle={ACCENT} />
      <Text font={16} fontWeight="heavy" fontDesign="rounded" foregroundStyle={INK}>数据获取失败</Text>
      <Text font={11} fontWeight="medium" foregroundStyle={MUTED_INK} lineLimit={3} multilineTextAlignment="center">{message}</Text>
    </VStack>
  )
}

/** 渲染小组件并安排下一次公开接口刷新。 */
async function showWidget(): Promise<void> {
  const reloadPolicy: WidgetReloadPolicy = {
    policy: "after",
    date: new Date(Date.now() + REFRESH_INTERVAL_MINUTES * 60 * 1000),
  }

  try {
    const dashboard = await fetchDashboard()
    Widget.present(<DashboardWidget dashboard={dashboard} />, reloadPolicy)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    Widget.present(
      <ZStack frame={{ minWidth: 0, maxWidth: Infinity, minHeight: 0, maxHeight: Infinity }}>
        <PaperBackground />
        <ErrorWidget message={message} />
      </ZStack>,
      reloadPolicy,
    )
  }
}

// 注意：`Widget.present()` 之后脚本上下文会被立即销毁，不能在其后再写逻辑。
showWidget()
