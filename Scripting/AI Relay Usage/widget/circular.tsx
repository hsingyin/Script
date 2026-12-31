import { Gauge, Text } from "scripting";
import { Logo } from "./comp/header";
import { WidgetData } from "./small";

export function View(props: WidgetData) {
  const { used, total } = props;
  const percent =
    used != null && total != null && total > 0
      ? Math.round((used / total) * 100)
      : null;

  if (percent == null) {
    const text =
      props.remaining != null
        ? props.remaining.toFixed(props.remaining >= 1000 ? 0 : 2)
        : "∞";
    return <Text font={"headline"}>{text}</Text>;
  }

  return (
    <Gauge
      gaugeStyle={"accessoryCircular"}
      min={0}
      max={100}
      value={percent}
      tint={"tertiaryLabel"}
      label={
        <Logo
          size={10}
          provider={props.provider}
          providerId={props.providerId}
          logoVersion={props.logoVersion}
        />
      }
      currentValueLabel={<Text>{`${percent}%`}</Text>}
    />
  );
}