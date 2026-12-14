import { View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import type { CandidateAction } from "@/@types";
import { Icon } from "@/ui";
import { SWIPE_RING } from "@/utils";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
// the arc draws in currentColor, so the theme sets it once
const ThemedSvg = withUnistyles(Svg);

type SwipeRingProps = {
  action: CandidateAction;
  /** 0 at rest, 1 where a release throws the card */
  progress: SharedValue<number>;
};

// a heart or a cross in a ring that fills as the card is dragged: full, letting go likes or passes
export function SwipeRing({ action, progress }: SwipeRingProps) {
  const isLike = action === "like";
  const boxStyle = useAnimatedStyle(() => ({
    opacity: Math.min(progress.value * 4, 1),
    transform: [{ scale: 0.8 + Math.min(progress.value, 1) * 0.2 }],
  }));
  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset:
      SWIPE_RING.circumference * (1 - Math.min(progress.value, 1)),
  }));

  return (
    <Animated.View style={[styles.ring(isLike), boxStyle]} pointerEvents="none">
      <ThemedSvg
        width={SWIPE_RING.size}
        height={SWIPE_RING.size}
        style={styles.arc}
        uniProps={(theme) => ({
          color: isLike ? theme.colors.green : theme.colors.red,
        })}
      >
        <AnimatedCircle
          cx={SWIPE_RING.size / 2}
          cy={SWIPE_RING.size / 2}
          r={SWIPE_RING.radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={SWIPE_RING.stroke}
          strokeLinecap="round"
          strokeDasharray={SWIPE_RING.circumference}
          animatedProps={arcProps}
          // the arc starts at the top
          transform={`rotate(-90 ${SWIPE_RING.size / 2} ${SWIPE_RING.size / 2})`}
        />
      </ThemedSvg>
      <View style={styles.icon}>
        <Icon
          name={isLike ? "heart-filled" : "x"}
          size={24}
          uniProps={(theme) => ({
            color: isLike ? theme.colors.green : theme.colors.red,
          })}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // in the top corner the card moves away from, on a dark disc with a faint track under the arc
  ring: (isLike: boolean) => ({
    position: "absolute",
    top: theme.vs(16),
    ...(isLike ? { left: theme.s(16) } : { right: theme.s(16) }),
    width: SWIPE_RING.size,
    height: SWIPE_RING.size,
    borderRadius: SWIPE_RING.size / 2,
    borderWidth: SWIPE_RING.stroke,
    borderColor: theme.colors.white20,
    backgroundColor: theme.colors.ink50,
  }),
  // over the border, not inside it: absolute children start within a view's border
  arc: {
    position: "absolute",
    top: -SWIPE_RING.stroke,
    left: -SWIPE_RING.stroke,
  },
  icon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
}));
