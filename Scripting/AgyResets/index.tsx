import {
  Button,
  Link,
  List,
  Navigation,
  NavigationStack,
  Script,
  Section,
  Text,
  Widget,
} from "scripting"
import type { WidgetFamily } from "scripting"

import { HEATMAP_WEEKS, REFRESH_INTERVAL_MINUTES, WEBSITE_URL, WIDGET_TITLE } from "./theme"

/** 打开指定尺寸的小组件预览，失败时弹出可读的错误提示。 */
async function previewWidget(family: WidgetFamily): Promise<void> {
  try {
    await Widget.preview({ family })
  } catch (error) {
    await Dialog.alert({
      title: "无法预览小组件",
      message: error instanceof Error && error.message
        ? error.message
        : "请关闭脚本后重新打开，或重启 Scripting 后重试。",
      buttonLabel: "关闭",
    })
  }
}

/** 打开小号组件预览。 */
function previewSmallWidget(): Promise<void> {
  return previewWidget("systemSmall")
}

/** 打开中号组件预览。 */
function previewMediumWidget(): Promise<void> {
  return previewWidget("systemMedium")
}

/** 打开大号组件预览。 */
function previewLargeWidget(): Promise<void> {
  return previewWidget("systemLarge")
}

/** 工具页：组件预览入口与数据来源说明。 */
function MainView() {
  return (
    <NavigationStack>
      <List navigationTitle={WIDGET_TITLE}>
        <Section
          header={<Text>小组件预览</Text>}
          footer={<Text font="caption2" foregroundStyle="secondaryLabel">{`添加桌面小组件后，数据每 ${REFRESH_INTERVAL_MINUTES} 分钟从 AGY Resets 公共接口更新，实际刷新时间由系统调度。`}</Text>}
        >
          <Button title="预览小号组件" action={previewSmallWidget} />
          <Button title="预览中号组件" action={previewMediumWidget} />
          <Button title="预览大号组件" action={previewLargeWidget} />
        </Section>
        <Section
          header={<Text>数据来源</Text>}
          footer={<Text font="caption2" foregroundStyle="secondaryLabel">{`仅展示公开的重置公告记录，不读取个人账号剩余额度，也不会执行任何重置操作。数据来自第三方站点 agyresets.com，与 Google、Antigravity 官方无隶属关系。中号与大号组件展示最近 ${HEATMAP_WEEKS} 周热力图。`}</Text>}
        >
          <Link url={WEBSITE_URL}>打开 AGY Resets</Link>
          <Link url="https://agyresets.com/api/docs">查看公共接口文档</Link>
        </Section>
      </List>
    </NavigationStack>
  )
}

/** 展示工具页，关闭后释放脚本资源。 */
async function run(): Promise<void> {
  await Navigation.present({ element: <MainView /> })
  Script.exit()
}

run()
