import type { ComponentProps } from "react";
import { View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { DIGIT_ENTER, DIGIT_EXIT } from "@/utils";
import { UIText } from "./UIText";

type UIRollingNumberProps = Omit<ComponentProps<typeof UIText>, "children"> & {
  value: string;
};

type RollingDigitProps = Omit<UIRollingNumberProps, "value"> & {
  digit: number;
};

function RollingDigit({ digit, style, ...textProps }: RollingDigitProps) {
  return (
    <View style={styles.window}>
      {/* sizes the window to one digit */}
      <UIText {...textProps} style={[style, styles.digit, styles.hidden]}>
        0
      </UIText>
      {/* keyed by the digit: a new one rises in as the old one rises out */}
      <Animated.View
        key={digit}
        style={styles.slot}
        entering={DIGIT_ENTER}
        exiting={DIGIT_EXIT}
      >
        <UIText {...textProps} style={[style, styles.digit]}>
          {digit}
        </UIText>
      </Animated.View>
    </View>
  );
}

// a number, or a text with one such as "2 selected": each digit swaps when it changes, the words stay plain
export function UIRollingNumber({
  value,
  accessibilityLabel = value,
  ...textProps
}: UIRollingNumberProps) {
  const parts = value.match(/\d|\D+/g) ?? [];
  // a digit is keyed by its place among the digits from the right, so a word that changes with the
  // number ("1 ocena", "2 oceny") does not remount the digits
  let digitsLeft = parts.filter((part) => /\d/.test(part)).length;

  // the number a screen opens with stays still; only a change animates
  return (
    <LayoutAnimationConfig skipEntering>
      <View
        style={styles.row}
        accessible
        accessibilityRole="text"
        accessibilityLabel={accessibilityLabel}
      >
        {parts.map((part, index) =>
          /\d/.test(part) ? (
            <RollingDigit
              key={`digit-${digitsLeft--}`}
              digit={Number(part)}
              {...textProps}
            />
          ) : (
            <UIText key={`text-${index}`} {...textProps}>
              {part}
            </UIText>
          ),
        )}
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  window: { overflow: "hidden" },
  // every digit the same width, so a rolling reel never changes the number's width
  digit: { fontVariant: ["tabular-nums"] },
  hidden: { opacity: 0 },
  // absolute, so the leaving digit and the arriving one share the window
  slot: { position: "absolute", top: 0, left: 0, right: 0 },
});
