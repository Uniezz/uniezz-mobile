import { useTranslation } from "react-i18next";

import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { useFeedLike, useStudentGate } from "@/hooks";
import { formatCompactCount } from "@/utils";
import { UIPressable, Icon, UIRollingNumber } from "@/ui";

type LikeButtonProps = {
  id: string;
  kind: "post" | "comment";
  liked: boolean;
  count: number;
};

export const LikeButton = ({ id, kind, liked, count }: LikeButtonProps) => {
  const { t } = useTranslation();
  const { mutate: setLike } = useFeedLike(id);
  const studentGate = useStudentGate();

  const scale = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const handlePress = () => {
    if (studentGate()) return;
    // a quick bump on tap, before the server answers
    if (!liked) {
      scale.set(
        withSequence(
          withTiming(1.3, { duration: 90 }),
          withTiming(1, { duration: 120 }),
        ),
      );
    }
    setLike({ kind, liked: !liked, likesCount: count });
  };

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={t(liked ? "apiState.unlike" : "apiState.like")}
      accessibilityState={{ selected: liked }}
      hitSlop={8}
      onPress={handlePress}
      style={styles.button}
    >
      <Animated.View style={heartStyle}>
        <Icon
          name={liked ? "heart-filled" : "heart"}
          size={16}
          uniProps={(theme) => ({
            color: liked ? theme.colors.red : theme.colors.white60,
          })}
        />
      </Animated.View>
      {/* keyed by the post: a recycled feed row shows its new count without rolling to it */}
      <UIRollingNumber
        key={id}
        value={formatCompactCount(count)}
        size="sm"
        weight="semibold"
        color={liked ? "error" : "secondary"}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
  },
}));
