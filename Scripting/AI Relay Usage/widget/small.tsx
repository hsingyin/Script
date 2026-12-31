import { Divider, Spacer, Text, VStack } from "scripting";
import { ProviderId } from "../class/api";
import { Header } from "./comp/header";

export interface WidgetData {
  isValid: boolean;
  remaining: number | null;
  used: number | null;
  total: number | null;
  unit: string;
  planName?: string;
  extra?: string;
  /** 供应商预设，用于 Logo 的 fallback */
  provider?: ProviderId;
  /** 供应商 id，用于按供应商查找 favicon */
  providerId: string;
  /** 自定义 logo 版本号 */
  logoVersion: number;
  /** 最近一次成功拉取余额的时间 */
  updatedAt: Date;
  /** 小组件标题（用户自定义，为空则用自动识别的站点名） */
  title: string;
}

/** 常见货币单位 → 符号；未知单位返回 null（保留原单位后缀展示） */
export function currencySymbol(unit: string): string | null {
  const u = (unit || "").trim().toUpperCase();
  switch (u) {
    case "CNY":
    case "RMB":
    case "CN¥":
    case "¥":
      return "¥";
    case "USD":
    case "$":
      return "$";
    case "EUR":
    case "€":
      return "€";
    case "GBP":
    case "£":
      return "£";
    default:
      return null;
  }
}

export function formatUpdateTime(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${m}/${day} ${h}:${min}`;
}

export function formatAmount(value: number | null, unit: string): string {
  if (value == null) return "--";
  const symbol = currencySymbol(unit);
  return symbol
    ? `${symbol} ${value.toFixed(2)}`
    : `${value.toFixed(2)} ${unit}`;
}

export function formatRemaining(d: WidgetData): string {
  if (d.remaining != null) return formatAmount(d.remaining, d.unit);
  if (d.extra && (d.extra.includes("无限制") || d.extra.includes("无限额度"))) {
    return "∞";
  }
  // 无剩余也无已用/总额度 → 视为无限额度
  if (d.used == null && d.total == null) return "∞";
  return "--";
}

export function View(props: WidgetData) {
  const { isValid } = props;
  return (
    <VStack padding={true} alignment={"leading"}>
      <Header
        provider={props.provider}
        providerId={props.providerId}
        logoVersion={props.logoVersion}
        status={isValid ? "ok" : "error"}
        title={props.title}
      />
      <Divider />
      <Text
        font={"caption"}
        foregroundStyle={"secondaryLabel"}
        padding={{ top: 5, bottom: 2 }}>
        {"余额"}
      </Text>
      <Text
        font={"largeTitle"}
        fontWeight={"bold"}
        monospacedDigit={true}
        lineLimit={1}
        minScaleFactor={0.6}>
        {formatRemaining(props)}
      </Text>
      <Spacer minLength={4} />
      <Text
        font={"caption2"}
        foregroundStyle={"secondaryLabel"}
        monospacedDigit={true}>
        {`更新于 ${formatUpdateTime(props.updatedAt)}`}
      </Text>
    </VStack>
  );
}