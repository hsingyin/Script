import type { DynamicShapeStyle } from "scripting"

/** 点击小组件跳转的来源站点。 */
export const WEBSITE_URL = "https://agyresets.com/zh-CN"
/** 小组件请求刷新的间隔（分钟），实际调度由系统决定。 */
export const REFRESH_INTERVAL_MINUTES = 15
/** 工具页与各尺寸小组件共用的标题。 */
export const WIDGET_TITLE = "AgyResets"
/** 一天的毫秒数。 */
export const DAY_IN_MS = 86400000
/** 热力图展示的周数。 */
export const HEATMAP_WEEKS = 26

/** 每次渲染都新建纸张底色对象，避免不同组件共享同一份可变样式。 */
export function paperStyle(): DynamicShapeStyle {
  return {
    light: { colors: ["#FFF4DD", "#FFEFD0"], startPoint: "topLeading", endPoint: "bottomTrailing" },
    dark: { colors: ["#241F1A", "#17130F"], startPoint: "topLeading", endPoint: "bottomTrailing" },
  }
}
/** 主文字颜色。 */
export const INK: DynamicShapeStyle = { light: "#26201A", dark: "#F6EEDF" }
/** 次级文字颜色。 */
export const MUTED_INK: DynamicShapeStyle = { light: "#5C5347", dark: "#C9BFB0" }
/** 固定深色墨水，用于浅色标签底色上的文字。 */
export const INK_SOLID = "#26201A"
/** 纸张点阵纹理颜色。 */
export const DOT_COLOR = "rgba(121, 100, 74, 0.18)"
/** 主强调色。 */
export const ACCENT = "#3D6EF5"
/** 触发限流类重置的颜色。 */
export const PEACH = "#FF8A5C"
/** 未标注类型重置的颜色。 */
export const PINK = "#F28DB8"
/** 统计卡片：重置次数。 */
export const SKY = "#86D9FA"
/** 统计卡片：最长间隔与高亮标签。 */
export const YELLOW = "#FFD84D"
/** 无记录日期的空格子。 */
export const EMPTY_CELL = "rgba(174, 142, 88, 0.13)"
