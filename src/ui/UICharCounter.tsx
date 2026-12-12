import Animated, { useReducedMotion } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import {
  CHAR_COUNTER_QUIET_RATIO,
  CHAR_COUNTER_SHAKE_ANIMATION,
  countChars,
} from "@/utils";
import { UIText } from "./UIText";

type UICharCounterProps = {
  value: string;
  max: number;
  /** shows only near the limit, for a composer that should not count every message */
  isQuiet?: boolean;
  isError?: boolean;
};

// `count / max` for a limited text field, counted as the server counts. Past the limit it turns amber and shakes on
// every extra character (only the colour with reduced motion)
export const UICharCounter = ({
  value,
  max,
  isQuiet,
  isError,
}: UICharCounterProps) => {
  const reduceMotion = useReducedMotion();
  const count = countChars(value);
  const isOver = count > max;
  if (isQuiet && !isError && count < max * CHAR_COUNTER_QUIET_RATIO)
    return null;

  return (
    // a new key per character past the limit restarts the shake
    <Animated.View
      key={isOver ? count : "within"}
      style={isOver && !reduceMotion ? CHAR_COUNTER_SHAKE_ANIMATION : undefined}
    >
      <UIText
        size="xs"
        accessibilityLabel={`${count} / ${max}`}
        style={styles.count(isOver || Boolean(isError))}
      >
        {count} / {max}
      </UIText>
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  count: (isWarning: boolean) => ({
    color: isWarning ? theme.colors.amber : theme.colors.white60,
    fontVariant: ["tabular-nums"],
  }),
}));
