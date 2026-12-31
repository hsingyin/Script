import {
  DynamicShapeStyle,
  HStack,
  Image,
  Script,
  ShapeStyle,
  Spacer,
  Text,
  VStack,
  Widget,
  ZStack
} from "scripting"
import {
  GraphData,
  Product,
  ProductDetail,
  VmDetail,
  findProductByParameter,
  formatMB,
  formatSpeed,
  formatUptime,
  getCookie,
  getDailyAverageUsageMb,
  getDaysUntilInvoice,
  getDaysUntilReset,
  getCachedProducts,
  loadAllGraphData,
  loadProductDetailStandard,
  loadProducts,
  loadVmDetails
} from "./dmit_data"

type WidgetState =
  | { kind: "error"; message: string }
  | {
      kind: "ready"
      product: Product
      detail: ProductDetail
      vmDetail: VmDetail | null
      graphData: GraphData
    }

function getUsagePercent(detail: ProductDetail): number {
  if (!detail.bwlimit) {
    return 0
  }
  return Math.round((detail.bwusage / detail.bwlimit) * 100)
}

function getTrafficSummary(detail: ProductDetail): {
  usedGb: string
  totalGb: string
  remainGb: string
  percent: number
} {
  const usedGb: string = (detail.bwusage / 1024).toFixed(1)
  const totalGb: string = (detail.bwlimit / 1024).toFixed(1)
  const remainGbValue: number = Math.max(detail.bwlimit - detail.bwusage, 0)
  const remainGb: string = (remainGbValue / 1024).toFixed(1)

  return {
    usedGb,
    totalGb,
    remainGb,
    percent: getUsagePercent(detail)
  }
}

function getCompactTrafficText(detail: ProductDetail): string {
  const usedGb: string = (detail.bwusage / 1024).toFixed(1)
  const totalGbValue: number = detail.bwlimit / 1024
  const totalGbText: string = totalGbValue >= 100 ? totalGbValue.toFixed(0) : totalGbValue.toFixed(1)
  return `${usedGb} / ${totalGbText}`
}

function getCompactRemainText(detail: ProductDetail): string {
  const remainGbValue: number = Math.max(detail.bwlimit - detail.bwusage, 0) / 1024
  const remainGbText: string = remainGbValue >= 100 ? remainGbValue.toFixed(0) : remainGbValue.toFixed(1)
  return `剩余${remainGbText} GB`
}

function getStatusText(vmDetail: VmDetail | null): string {
  const rawStatus: string = (vmDetail?.status ?? "未知").toLowerCase()
  if (rawStatus.includes("running") || rawStatus.includes("online") || rawStatus.includes("active")) {
    return "● 在线"
  }
  if (rawStatus.includes("stopped") || rawStatus.includes("offline")) {
    return "● 离线"
  }
  return `● ${vmDetail?.status ?? "未知"}`
}

function getStatusForegroundStyle(vmDetail: VmDetail | null): DynamicShapeStyle {
  const rawStatus: string = (vmDetail?.status ?? "未知").toLowerCase()

  if (rawStatus.includes("running") || rawStatus.includes("online") || rawStatus.includes("active")) {
    return {
      light: "rgba(52,199,89,1)" as ShapeStyle,
      dark: "rgba(48,209,88,1)" as ShapeStyle
    }
  }

  if (rawStatus.includes("stopped") || rawStatus.includes("offline")) {
    return {
      light: "rgba(255,59,48,1)" as ShapeStyle,
      dark: "rgba(255,105,97,1)" as ShapeStyle
    }
  }

  return getPrimaryTextStyle()
}

function getResetText(daysUntilReset: number | null): string {
  return daysUntilReset == null ? "重置 --" : `${daysUntilReset} 天后重置`
}

function getCompactResetText(daysUntilReset: number | null): string {
  return daysUntilReset == null ? "--" : `${daysUntilReset}天重置`
}

function getInvoiceText(daysUntilInvoice: number | null): string {
  return daysUntilInvoice == null ? "续费 --" : `续费 ${daysUntilInvoice}天`
}

function getCompactInvoiceText(daysUntilInvoice: number | null): string {
  return daysUntilInvoice == null ? "--" : `${daysUntilInvoice}d`
}

function getHostnameText(product: Product, detail: ProductDetail): string {
  return detail.hostname ?? product.name
}

function getCompactHeaderText(product: Product, detail: ProductDetail, maxLength: number): string {
  const rawText: string = getHostnameText(product, detail)
  if (rawText.length <= maxLength) {
    return rawText
  }
  return `${rawText.slice(0, Math.max(0, maxLength - 1))}…`
}

function getCompactCodeText(product: Product, maxLength: number): string {
  const rawText: string = product.code
  if (rawText.length <= maxLength) {
    return rawText
  }
  return `${rawText.slice(0, Math.max(0, maxLength - 1))}…`
}

function getSmallInstanceTitle(product: Product, detail: ProductDetail): string {
  const rawText: string = getHostnameText(product, detail)
  if (rawText.length <= 18) {
    return rawText
  }
  return `${rawText.slice(0, 18)}…`
}

function getSmallProductSubtitle(product: Product): string {
  const rawText: string = product.code
  if (rawText.length <= 18) {
    return rawText
  }
  return `${rawText.slice(0, 18)}…`
}

function getRootBackgroundStyle(): DynamicShapeStyle {
  return {
    light: "rgba(245,245,247,1)" as ShapeStyle,
    dark: "rgba(28,28,30,1)" as ShapeStyle
  }
}

function getCardBackgroundStyle(): DynamicShapeStyle {
  return {
    light: "rgba(234,234,238,0.98)" as ShapeStyle,
    dark: "rgba(52,52,55,0.98)" as ShapeStyle
  }
}

function getTrackBackgroundStyle(): DynamicShapeStyle {
  return {
    light: "rgba(60,60,67,0.10)" as ShapeStyle,
    dark: "rgba(255,255,255,0.09)" as ShapeStyle
  }
}

function getAccentCapsuleBackgroundStyle(): DynamicShapeStyle {
  return {
    light: "rgba(52,199,89,0.16)" as ShapeStyle,
    dark: "rgba(52,199,89,0.22)" as ShapeStyle
  }
}

function getInvoiceBadgeBackgroundStyle(daysUntilInvoice: number | null): DynamicShapeStyle {
  if (daysUntilInvoice != null && daysUntilInvoice < 30) {
    return {
      light: "rgba(255,59,48,0.16)" as ShapeStyle,
      dark: "rgba(255,59,48,0.22)" as ShapeStyle
    }
  }

  return {
    light: "rgba(52,199,89,0.16)" as ShapeStyle,
    dark: "rgba(52,199,89,0.22)" as ShapeStyle
  }
}

function getInvoiceBadgeForegroundStyle(daysUntilInvoice: number | null): DynamicShapeStyle {
  if (daysUntilInvoice != null && daysUntilInvoice < 30) {
    return {
      light: "rgba(255,59,48,1)" as ShapeStyle,
      dark: "rgba(255,105,97,1)" as ShapeStyle
    }
  }

  return {
    light: "rgba(52,199,89,1)" as ShapeStyle,
    dark: "rgba(48,209,88,1)" as ShapeStyle
  }
}

function getPrimaryTextStyle(): DynamicShapeStyle {
  return {
    light: "rgba(0,0,0,0.96)" as ShapeStyle,
    dark: "rgba(255,255,255,0.96)" as ShapeStyle
  }
}

function getSecondaryTextStyle(): DynamicShapeStyle {
  return {
    light: "rgba(60,60,67,0.72)" as ShapeStyle,
    dark: "rgba(235,235,245,0.62)" as ShapeStyle
  }
}

function getTrafficAccentTextStyle(): DynamicShapeStyle {
  return {
    light: "rgba(40,205,65,1)" as ShapeStyle,
    dark: "rgba(48,209,88,1)" as ShapeStyle
  }
}

function getProgressBarWidth(family: "small" | "medium" | "large"): number {
  const widgetWidth: number = Widget.displaySize.width

  if (family === "small") {
    return Math.max(96, widgetWidth - 24)
  }

  if (family === "medium") {
    return Math.max(180, widgetWidth - 42)
  }

  return Math.max(220, widgetWidth - 50)
}

function getProgressBarHeight(family: "small" | "medium" | "large"): number {
  if (family === "small") {
    return 11
  }

  return 12
}

function getProgressFillWidth(percent: number, family: "small" | "medium" | "large"): number {
  const clampedPercent: number = Math.max(0, Math.min(100, percent))
  const totalWidth: number = getProgressBarWidth(family)

  if (clampedPercent <= 0) {
    return 0
  }

  const rawWidth: number = (totalWidth * clampedPercent) / 100
  return Math.min(totalWidth, Math.max(6, rawWidth))
}

function ProgressBar(props: { percent: number; family: "small" | "medium" | "large" }) {
  const trackWidth: number = getProgressBarWidth(props.family)
  const trackHeight: number = getProgressBarHeight(props.family)
  const fillWidth: number = getProgressFillWidth(props.percent, props.family)

  return (
    <ZStack
      alignment="leading"
      frame={{
        maxWidth: "infinity",
        alignment: "leading"
      }}
    >
      <HStack
        frame={{
          width: trackWidth,
          height: trackHeight,
          alignment: "leading"
        }}
        widgetBackground={{
          style: getTrackBackgroundStyle(),
          shape: {
            type: "capsule",
            style: "continuous"
          }
        }}
      />
      {fillWidth > 0 ? (
        <HStack
          frame={{
            width: fillWidth,
            height: trackHeight,
            alignment: "leading"
          }}
          widgetAccentable
          widgetBackground={{
            style: "rgba(52,199,89,0.95)",
            shape: {
              type: "capsule",
              style: "continuous"
            }
          }}
        />
      ) : null}
    </ZStack>
  )
}

function ErrorView(props: { message: string }) {
  return (
    <VStack
      alignment="leading"
      spacing={8}
      padding={{ horizontal: 14, vertical: 22 }}
      widgetBackground={{
        style: getRootBackgroundStyle(),
        shape: {
          type: "rect",
          cornerRadius: 22,
          style: "continuous"
        }
      }}
    >
      <Text font="headline">DMIT</Text>
      <Text font="subheadline">组件加载失败</Text>
      <Text font="caption">{props.message}</Text>
    </VStack>
  )
}

function AccessoryCircularView(props: { product: Product; detail: ProductDetail }) {
  const summary = getTrafficSummary(props.detail)
  return (
    <VStack spacing={2}>
      <Text widgetAccentable font="headline">{`${summary.percent}%`}</Text>
      <Text font="caption2">{props.product.code}</Text>
    </VStack>
  )
}

function AccessoryInlineView(props: { product: Product; detail: ProductDetail }) {
  const summary = getTrafficSummary(props.detail)
  return <Text>{`${props.product.code} · ${summary.percent}%`}</Text>
}

function AccessoryRectangularView(props: { product: Product; detail: ProductDetail }) {
  const summary = getTrafficSummary(props.detail)
  return (
    <VStack
      alignment="leading"
      spacing={4}
      padding={8}
      widgetBackground={{
        style: getCardBackgroundStyle(),
        shape: {
          type: "rect",
          cornerRadius: 14,
          style: "continuous"
        }
      }}
    >
      <HStack>
        <Text font="caption">{props.product.code}</Text>
        <Spacer />
        <Text widgetAccentable font="headline">{`${summary.percent}%`}</Text>
      </HStack>
      <Text font="caption2">{`Traffic ${summary.usedGb} / ${summary.totalGb} GB`}</Text>
      <Text font="caption2">{`剩余 ${summary.remainGb} GB`}</Text>
    </VStack>
  )
}

function SmallWidgetView(props: { product: Product; detail: ProductDetail }) {
  const summary = getTrafficSummary(props.detail)
  const daysUntilReset: number | null = getDaysUntilReset(props.detail.regdate)
  const daysUntilInvoice: number | null = getDaysUntilInvoice(props.detail.nextinvoicedate)

  return (
    <VStack
          alignment="leading"
          spacing={6}
          padding={{ horizontal: 8, vertical: 24 }}
          widgetBackground={{
        style: getRootBackgroundStyle(),
        shape: {
          type: "rect",
          cornerRadius: 26,
          style: "continuous"
        }
      }}
    >
      <VStack alignment="leading" spacing={1} padding={{ leading: 4 }}>
              <Text font="caption" fontWeight="bold" foregroundStyle={getPrimaryTextStyle()}>{getSmallInstanceTitle(props.product, props.detail)}</Text>
              <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{getSmallProductSubtitle(props.product)}</Text>
            </VStack>

      <VStack
              alignment="leading"
              spacing={5}
              padding={{ horizontal: 4, vertical: 8 }}
              widgetBackground={{
                style: getCardBackgroundStyle(),
                shape: {
                  type: "rect",
                  cornerRadius: 12,
                  style: "continuous"
                }
              }}
      >
        <HStack spacing={1}>
                  <Image
                    systemName="globe"
                    renderingMode="template"
                    symbolRenderingMode="hierarchical"
                    imageScale="small"
                    foregroundStyle={{
                      primary: "rgba(120,120,128,0.9)",
                      secondary: "rgba(120,120,128,0.6)"
                    }}
                  />
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>Traffic</Text>
                  <Spacer />
                  <Text font={{ name: "SF Pro Text", size: 12 }} fontWeight="medium" foregroundStyle={getSecondaryTextStyle()}>{`${summary.usedGb}/${summary.totalGb} GB`}</Text>
                </HStack>

        <HStack alignment="bottom">
                  <Text
                    font={{ name: "SF Pro Rounded", size: 30 }}
                    fontWeight="bold"
                    foregroundStyle={getTrafficAccentTextStyle()}
                  >
                    {`${summary.percent}%`}
                  </Text>
                  <Spacer />
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{getCompactRemainText(props.detail)}</Text>
                </HStack>

        <ProgressBar percent={summary.percent} family="small" />
      </VStack>

      <HStack alignment="center" padding={{ trailing: 4 }}>
              <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{daysUntilReset == null ? "--" : `${daysUntilReset}天后重置`}</Text>
              <Spacer />
              <HStack
                spacing={0}
                padding={{ horizontal: 3, vertical: 4 }}
                widgetBackground={{
                  style: getInvoiceBadgeBackgroundStyle(daysUntilInvoice),
                  shape: {
                    type: "rect",
                    cornerRadius: 4,
                    style: "continuous"
                  }
                }}
              >
                <Text
                  font="caption2"
                  fontWeight="bold"
                  foregroundStyle={getInvoiceBadgeForegroundStyle(daysUntilInvoice)}
                >
                  {getInvoiceText(daysUntilInvoice)}
                </Text>
              </HStack>
            </HStack>
    </VStack>
  )
}

function MediumWidgetView(props: { product: Product; detail: ProductDetail; vmDetail: VmDetail | null }) {
  const summary = getTrafficSummary(props.detail)
  const dailyAverageMb: number | null = getDailyAverageUsageMb(props.detail.regdate, props.detail.bwusage)
  const daysUntilReset: number | null = getDaysUntilReset(props.detail.regdate)
  const daysUntilInvoice: number | null = getDaysUntilInvoice(props.detail.nextinvoicedate)

  return (
    <VStack
          alignment="leading"
          spacing={1}
          padding={{ horizontal: 14, vertical: 12 }}
          widgetBackground={{
        style: getRootBackgroundStyle(),
        shape: {
          type: "rect",
          cornerRadius: 28,
          style: "continuous"
        }
      }}
    >
      <HStack alignment="center">
                          <VStack alignment="leading" spacing={0}>
                            <Text font="headline" foregroundStyle={getPrimaryTextStyle()}>{props.product.code}</Text>
                            <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`${getCompactHeaderText(props.product, props.detail, 20)}  ${props.detail.dedicatedip ?? ""}`}</Text>
                          </VStack>
                    <Spacer />
                    <Text
                      font="caption2"
                      foregroundStyle={getStatusForegroundStyle(props.vmDetail)}
                    >
                      {getStatusText(props.vmDetail)}
                    </Text>
                  </HStack>
      <VStack
              alignment="leading"
              spacing={1}
              padding={{ horizontal: 7, vertical: 4 }}
              widgetBackground={{
                style: getCardBackgroundStyle(),
                shape: {
                  type: "rect",
                  cornerRadius: 12,
                  style: "continuous"
                }
              }}
      >
        <HStack spacing={2}>
                  <Image
                    systemName="globe"
                    renderingMode="template"
                    symbolRenderingMode="hierarchical"
                    imageScale="small"
                    foregroundStyle={{
                      primary: "rgba(120,120,128,0.9)",
                      secondary: "rgba(120,120,128,0.6)"
                    }}
                  />
                  <Text font="caption" foregroundStyle={getSecondaryTextStyle()}>Traffic</Text>
                  <Spacer />
                  <Text
                    font={{ name: "SF Pro Text", size: 18 }}
                    fontWeight="bold"
                    foregroundStyle={getPrimaryTextStyle()}
                  >
                    {`${summary.usedGb} / ${summary.totalGb} GB`}
                  </Text>
                </HStack>

        <HStack alignment="bottom">
                  <Text
                                      font={{ name: "SF Compact Rounded", size: 32 }}
                                      fontWeight="black"
                                      foregroundStyle={getTrafficAccentTextStyle()}
                                    >
                                      {`${summary.percent}%`}
                                    </Text>
                  <Spacer />
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`剩余 ${summary.remainGb} GB`}</Text>
                </HStack>

        <VStack padding={{ vertical: 2 }}>
                  <ProgressBar percent={summary.percent} family="medium" />
                </VStack>

        <HStack alignment="bottom">
                  <VStack alignment="leading" spacing={2}>
                    <HStack spacing={14}>
                      <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`↙ 入站 ${formatMB(props.detail.bwusage_in ?? 0)}`}</Text>
                      <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`↗ 出站 ${formatMB(props.detail.bwusage_out ?? 0)}`}</Text>
                    </HStack>
                    <HStack spacing={14}>
                      <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{dailyAverageMb == null ? "日均 --" : `日均 ${formatMB(dailyAverageMb)}`}</Text>
                      <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{getResetText(daysUntilReset)}</Text>
                    </HStack>
                  </VStack>
                  <Spacer />
                  <HStack
                    spacing={0}
                    padding={{ horizontal: 4, vertical: 2 }}
                    widgetBackground={{
                      style: getInvoiceBadgeBackgroundStyle(daysUntilInvoice),
                      shape: {
                        type: "rect",
                        cornerRadius: 4,
                        style: "continuous"
                      }
                    }}
                  >
                    <Text
                      font="caption2"
                      fontWeight="bold"
                      foregroundStyle={getInvoiceBadgeForegroundStyle(daysUntilInvoice)}
                    >
                      {getInvoiceText(daysUntilInvoice)}
                    </Text>
                  </HStack>
                </HStack>
      </VStack>
    </VStack>
  )
}

function LargeWidgetView(props: {
  product: Product
  detail: ProductDetail
  vmDetail: VmDetail | null
  graphData: GraphData
}) {
  const summary = getTrafficSummary(props.detail)
  const daysUntilInvoice: number | null = getDaysUntilInvoice(props.detail.nextinvoicedate)
  const daysUntilReset: number | null = getDaysUntilReset(props.detail.regdate)
  const dailyAverageMb: number | null = getDailyAverageUsageMb(props.detail.regdate, props.detail.bwusage)
  const latestCpu: number | null = props.graphData.cpu?.datasets?.[0]?.data?.slice(-1)?.[0] ?? null
  const latestNetIn: number | null = props.graphData.net?.datasets?.[0]?.data?.slice(-1)?.[0] ?? null
  const latestNetOut: number | null = props.graphData.net?.datasets?.[1]?.data?.slice(-1)?.[0] ?? null
  const memUsagePercent: number | null =
    props.vmDetail?.maxmem != null && props.vmDetail?.mem != null && props.vmDetail.maxmem > 0
      ? (props.vmDetail.mem / props.vmDetail.maxmem) * 100
      : null
  const largeRootBackgroundStyle: DynamicShapeStyle = {
    light: "rgba(255,255,255,1)" as ShapeStyle,
    dark: "rgba(28,28,30,1)" as ShapeStyle
  }

  const uptimeText: string = props.vmDetail?.uptime != null
      ? (() => {
          const uptime: { days: number; hours: number; mins: number } = formatUptime(props.vmDetail.uptime)
          return `${uptime.hours}h ${uptime.mins}m`
        })()
      : "--"
    const uptimeDaysText: string = props.vmDetail?.uptime != null
      ? `${formatUptime(props.vmDetail.uptime).days} 天`
      : "-- 天"

  return (
    <VStack
          alignment="leading"
          spacing={4}
          padding={{ horizontal: 16, vertical: 6 }}
          frame={{ maxWidth: Infinity, alignment: "leading" }}
          widgetBackground={{
        style: largeRootBackgroundStyle,
        shape: {
          type: "rect",
          cornerRadius: 28,
          style: "continuous"
        }
      }}
    >
      <HStack alignment="center">
                    <VStack alignment="leading" spacing={0}>
                      <Text font="title3" fontWeight="bold" foregroundStyle={getPrimaryTextStyle()}>{props.product.code}</Text>
                      <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`${getCompactHeaderText(props.product, props.detail, 24)}  ${props.detail.dedicatedip ?? ""}`}</Text>
                    </VStack>
              <Spacer />
              <Text
                        font="caption2"
                        foregroundStyle={getStatusForegroundStyle(props.vmDetail)}
                      >
                        {getStatusText(props.vmDetail)}
                      </Text>
            </HStack>
      <HStack spacing={8}>
        <VStack
                  alignment="leading"
                  spacing={2}
                  padding={9}
                  frame={{ maxWidth: Infinity, minHeight: 76, alignment: "leading" }}
                  widgetBackground={{
                    style: getCardBackgroundStyle(),
                    shape: {
                      type: "rect",
                      cornerRadius: 12,
                      style: "continuous"
                    }
                  }}
                >
                  <HStack spacing={4}>
                    <Image
                      systemName="server.rack"
                      renderingMode="template"
                      symbolRenderingMode="hierarchical"
                      imageScale="small"
                      foregroundStyle={{
                        primary: "rgba(120,120,128,0.9)",
                        secondary: "rgba(120,120,128,0.6)"
                      }}
                    />
                    <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>服务器</Text>
                  </HStack>
                  <Text font="title3" foregroundStyle={getPrimaryTextStyle()}>{uptimeDaysText}</Text>
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{uptimeText}</Text>
                </VStack>

        <VStack
                  alignment="leading"
                  spacing={2}
                  padding={9}
                  frame={{ maxWidth: Infinity, minHeight: 76, alignment: "leading" }}
                  widgetBackground={{
                    style: getCardBackgroundStyle(),
                    shape: {
                      type: "rect",
                      cornerRadius: 12,
                      style: "continuous"
                    }
                  }}
                >
                  <HStack spacing={4}>
                    <Image
                      systemName="calendar"
                      renderingMode="template"
                      symbolRenderingMode="hierarchical"
                      imageScale="small"
                      foregroundStyle={{
                        primary: "rgba(120,120,128,0.9)",
                        secondary: "rgba(120,120,128,0.6)"
                      }}
                    />
                    <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>续费</Text>
                  </HStack>
                  <Text font="title3" foregroundStyle={getTrafficAccentTextStyle()}>{daysUntilInvoice == null ? "-- 天" : `${daysUntilInvoice} 天`}</Text>
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{props.detail.nextinvoicedate ?? "--"}</Text>
                </VStack>
      </HStack>

      <VStack
              alignment="leading"
              spacing={5}
              padding={{ horizontal: 9, vertical: 11 }}
              widgetBackground={{
                style: getCardBackgroundStyle(),
                shape: {
                  type: "rect",
                  cornerRadius: 12,
                  style: "continuous"
                }
              }}
      >
        <HStack spacing={2}>
                  <Image
                    systemName="globe"
                    renderingMode="template"
                    symbolRenderingMode="hierarchical"
                    imageScale="small"
                    foregroundStyle={{
                      primary: "rgba(120,120,128,0.9)",
                      secondary: "rgba(120,120,128,0.6)"
                    }}
                  />
                  <Text font="caption" foregroundStyle={getSecondaryTextStyle()}>Traffic</Text>
                  <Spacer />
                  <Text font={{ name: "SF Pro Text", size: 18 }} fontWeight="bold" foregroundStyle={getPrimaryTextStyle()}>{`${summary.usedGb} / ${summary.totalGb} GB`}</Text>
                </HStack>

                <HStack alignment="bottom">
                  <Text font={{ name: "SF Pro Rounded", size: 36 }} fontWeight="bold" foregroundStyle={getTrafficAccentTextStyle()}>{`${summary.percent}%`}</Text>
                  <Spacer />
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`剩余 ${summary.remainGb} GB`}</Text>
                </HStack>

        <ProgressBar percent={summary.percent} family="large" />

        <HStack>
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`↙ 入站 ${formatMB(props.detail.bwusage_in ?? 0)}`}</Text>
                  <Spacer />
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`↗ 出站 ${formatMB(props.detail.bwusage_out ?? 0)}`}</Text>
                </HStack>

        <HStack>
          <Text font="caption2">{dailyAverageMb == null ? "日均 --" : `日均 ${formatMB(dailyAverageMb)}`}</Text>
          <Spacer />
          <Text font="caption2">{getResetText(daysUntilReset)}</Text>
          <Spacer />
          <HStack
                      spacing={0}
                      padding={{ horizontal: 4, vertical: 3 }}
                      widgetBackground={{
                        style: getInvoiceBadgeBackgroundStyle(daysUntilInvoice),
                        shape: {
                          type: "rect",
                          cornerRadius: 4,
                          style: "continuous"
                        }
                      }}
                    >
                      <Text
                        font="caption2"
                        fontWeight="bold"
                        foregroundStyle={getInvoiceBadgeForegroundStyle(daysUntilInvoice)}
                      >
                        {getInvoiceText(daysUntilInvoice)}
                      </Text>
                    </HStack>
        </HStack>
      </VStack>

      <HStack alignment="top" spacing={8}>
        <VStack
                  alignment="leading"
                  spacing={4}
                  padding={8}
                  frame={{ maxWidth: Infinity, minHeight: 74, alignment: "leading" }}
                  widgetBackground={{
                    style: getCardBackgroundStyle(),
                    shape: {
                      type: "rect",
                      cornerRadius: 12,
                      style: "continuous"
                    }
                  }}
                >
                  <HStack spacing={4}>
                    <Image
                      systemName="cpu"
                      renderingMode="template"
                      symbolRenderingMode="hierarchical"
                      imageScale="small"
                      foregroundStyle={{
                        primary: "rgba(120,120,128,0.9)",
                        secondary: "rgba(120,120,128,0.6)"
                      }}
                    />
                    <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>CPU</Text>
                  </HStack>
                  <Text font="subheadline" foregroundStyle={getPrimaryTextStyle()}>{latestCpu == null ? "--" : `${latestCpu.toFixed(1)}%`}</Text>
                  <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>{`RAM ${memUsagePercent == null ? "--" : `${memUsagePercent.toFixed(1)}%`}`}</Text>
                </VStack>

        <VStack
                  alignment="leading"
                  spacing={4}
                  padding={8}
                  frame={{ maxWidth: Infinity, minHeight: 74, alignment: "leading" }}
                  widgetBackground={{
                    style: getCardBackgroundStyle(),
                    shape: {
                      type: "rect",
                      cornerRadius: 12,
                      style: "continuous"
                    }
                  }}
                >
                  <HStack spacing={4}>
                    <Image
                      systemName="antenna.radiowaves.left.and.right"
                      renderingMode="template"
                      symbolRenderingMode="hierarchical"
                      imageScale="small"
                      foregroundStyle={{
                        primary: "rgba(120,120,128,0.9)",
                        secondary: "rgba(120,120,128,0.6)"
                      }}
                    />
                    <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>NET</Text>
                  </HStack>
                  <Text font="caption2" foregroundStyle={getPrimaryTextStyle()}>{latestNetIn == null ? "↙ --" : `↙ ${formatSpeed(latestNetIn)}`}</Text>
                  <Text font="caption2" foregroundStyle={getPrimaryTextStyle()}>{latestNetOut == null ? "↗ --" : `↗ ${formatSpeed(latestNetOut)}`}</Text>
                </VStack>

        <VStack
                  alignment="leading"
                  spacing={4}
                  padding={8}
                  frame={{ maxWidth: Infinity, minHeight: 74, alignment: "leading" }}
                  widgetBackground={{
                    style: getCardBackgroundStyle(),
                    shape: {
                      type: "rect",
                      cornerRadius: 12,
                      style: "continuous"
                    }
                  }}
                >
                  <HStack spacing={4}>
                    <Image
                      systemName="calendar"
                      renderingMode="template"
                      symbolRenderingMode="hierarchical"
                      imageScale="small"
                      foregroundStyle={{
                        primary: "rgba(120,120,128,0.9)",
                        secondary: "rgba(120,120,128,0.6)"
                      }}
                    />
                    <Text font="caption2" foregroundStyle={getSecondaryTextStyle()}>日期</Text>
                  </HStack>
                  <Text font="caption2" foregroundStyle={getPrimaryTextStyle()}>{props.detail.regdate == null ? "注册 --" : `注册 ${props.detail.regdate}`}</Text>
                  <Text font="caption2" foregroundStyle={getPrimaryTextStyle()}>{props.detail.nextinvoicedate == null ? "到期 --" : `到期 ${props.detail.nextinvoicedate}`}</Text>
                </VStack>
      </HStack>
    </VStack>
  )
}

function WidgetRoot(props: { state: WidgetState }) {
  if (props.state.kind === "error") {
    return <ErrorView message={props.state.message} />
  }

  const { product, detail, vmDetail, graphData } = props.state

  switch (Widget.family) {
    case "accessoryCircular":
      return <AccessoryCircularView product={product} detail={detail} />
    case "accessoryInline":
      return <AccessoryInlineView product={product} detail={detail} />
    case "accessoryRectangular":
      return <AccessoryRectangularView product={product} detail={detail} />
    case "systemSmall":
      return <SmallWidgetView product={product} detail={detail} />
    case "systemLarge":
    case "systemExtraLarge":
      return <LargeWidgetView product={product} detail={detail} vmDetail={vmDetail} graphData={graphData} />
    case "systemMedium":
        default:
          return <MediumWidgetView product={product} detail={detail} vmDetail={vmDetail} />
  }
}

async function buildWidgetState() {
  const cookie: string | null = getCookie()
  if (!cookie) {
    const errorState: WidgetState = { kind: "error", message: "请先在 App 内设置 Cookie" }
    return errorState
  }

  let products: Product[] = getCachedProducts()
  if (products.length === 0) {
    products = await loadProducts()
  }

  if (products.length === 0) {
    const errorState: WidgetState = { kind: "error", message: "未找到产品数据，请检查 Cookie 是否有效" }
    return errorState
  }

  const widgetParameter: string = Widget.parameter || Script.widgetParameter || ""
    const product: Product | null = findProductByParameter(products, widgetParameter)
    if (!product) {
      const errorState: WidgetState = { kind: "error", message: "未找到可用产品" }
      return errorState
    }
  try {
    if (Widget.family === "systemLarge" || Widget.family === "systemExtraLarge") {
      const [detail, vmDetail, graphData] = await Promise.all([
        loadProductDetailStandard(String(product.id)),
        loadVmDetails(String(product.id)),
        loadAllGraphData(String(product.id))
      ])

      const readyState: WidgetState = {
        kind: "ready",
        product,
        detail,
        vmDetail,
        graphData
      }
      return readyState
    }

    if (Widget.family === "systemMedium") {
          const [detail, vmDetail] = await Promise.all([
            loadProductDetailStandard(String(product.id)),
            loadVmDetails(String(product.id))
          ])

          const readyState: WidgetState = {
            kind: "ready",
            product,
            detail,
            vmDetail,
            graphData: {}
          }
          return readyState
        }

        const detail: ProductDetail = await loadProductDetailStandard(String(product.id))
        const readyState: WidgetState = {
          kind: "ready",
          product,
          detail,
          vmDetail: null,
          graphData: {}
        }
        return readyState
  } catch (error: unknown) {
    const errorState: WidgetState = {
      kind: "error",
      message: `加载失败: ${String(error)}`
    }
    return errorState
  }
}

async function run() {
  const state: WidgetState = await buildWidgetState()

  Widget.present(<WidgetRoot state={state} />, {
    reloadPolicy: {
      policy: "after",
      date: new Date(Date.now() + 1000 * 60 * 30)
    }
  })

  Script.exit()
}

void run()