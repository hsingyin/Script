import { Text } from "scripting";
import { formatAmount, formatRemaining, WidgetData } from "./small";

export function View(props: WidgetData) {
  const remaining = formatRemaining(props);
  const used =
    props.used != null ? ` · 已用 ${formatAmount(props.used, props.unit)}` : "";
  return (
    <Text
      font={"subheadline"}
      fontWeight={"semibold"}
      monospacedDigit={true}
      lineLimit={1}>
      {`中转余额 ${remaining}${used}`}
    </Text>
  );
}