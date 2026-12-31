import { HStack, Spacer, Text, VStack } from "scripting";
import { Header, StatusDot } from "./comp/header";
import {
  formatAmount,
  formatRemaining,
  formatUpdateTime,
  WidgetData,
} from "./small";

export function View(props: WidgetData) {
  const { used, total, planName, unit, provider, isValid, providerId, title, updatedAt } =
    props;
  return (
    <HStack padding={true} spacing={12} alignment="top">
      <VStack
        alignment={"leading"}
        spacing={2}
        frame={{ maxWidth: "infinity" }}>
        <Header
          provider={provider}
          providerId={providerId}
          logoVersion={props.logoVersion}
          title={title}
          showStatusDot={false}
        />
        <Spacer minLength={6} />
        <Text font={"caption"} foregroundStyle={"secondaryLabel"}>
          {"余额"}
        </Text>
        <Text
          font={"title2"}
          fontWeight={"bold"}
          monospacedDigit={true}
          lineLimit={1}
          minScaleFactor={0.6}>
          {formatRemaining(props)}
        </Text>
        <Spacer minLength={6} />
        <Text font={"caption"} foregroundStyle={"secondaryLabel"}>
          {"已用"}
        </Text>
        <Text
          font={"title2"}
          fontWeight={"bold"}
          monospacedDigit={true}
          lineLimit={1}
          minScaleFactor={0.6}
          foregroundStyle={
            used != null && used > 0 ? "systemRed" : "secondaryLabel"
          }>
          {formatAmount(used, unit)}
        </Text>
        <Spacer minLength={6} />
        <Text
          font={"caption2"}
          foregroundStyle={"secondaryLabel"}
          monospacedDigit={true}>
          {`更新于 ${formatUpdateTime(updatedAt)}`}
        </Text>
      </VStack>

      <VStack alignment={"trailing"} spacing={6}>
        <StatusDot status={isValid ? "ok" : "error"} />
        <Spacer minLength={6} />
        {total != null ? (
          <>
            <Text font={"caption"} foregroundStyle={"secondaryLabel"}>
              {"总额"}
            </Text>
            <Text
              font={"subheadline"}
              fontWeight={"semibold"}
              monospacedDigit={true}
              lineLimit={1}
              minScaleFactor={0.6}>
              {formatAmount(total, unit)}
            </Text>
          </>
        ) : null}
        {planName &&
        !planName.startsWith("Key:") &&
        !planName.startsWith("sk-") &&
        !planName.startsWith("令牌") ? (
          <Text
            font={"caption"}
            foregroundStyle={"secondaryLabel"}
            lineLimit={1}
            minScaleFactor={0.7}>
            {planName}
          </Text>
        ) : null}
      </VStack>
    </HStack>
  );
}
