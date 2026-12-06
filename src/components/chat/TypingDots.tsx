import { View } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import {
  TYPING_DOT_DELAYS,
  TYPING_DOT_DURATION,
  TYPING_DOT_END,
  TYPING_DOT_START,
} from "@/utils";

// beside "typing…": three dots pulsing one after another on the native animator
export const TypingDots = () => (
  <View style={styles.dots}>
    {TYPING_DOT_DELAYS.map((delay) => (
      <EaseView
        key={delay}
        initialAnimate={TYPING_DOT_START}
        animate={TYPING_DOT_END}
        transition={{
          type: "timing",
          duration: TYPING_DOT_DURATION,
          easing: "easeInOut",
          loop: "reverse",
          delay,
        }}
        style={styles.dot}
      />
    ))}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(2),
  },
  dot: {
    width: theme.s(4),
    height: theme.s(4),
    borderRadius: theme.s(2),
    backgroundColor: theme.colors.lavender,
  },
}));
