import { useTranslation } from "react-i18next";
import { View } from "react-native";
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
  /** makes the count its own button, which opens who liked it; without it the count likes too */
  onCountPress?: () => void;
};

export const LikeButton = ({
  id,
  kind,
  liked,
  count,
  onCountPress,
}: LikeButtonProps) => {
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

  // keyed by the post: a recycled feed row shows its new count without rolling to it
  const countText = (
    <UIRollingNumber
      key={id}
      value={formatCompactCount(count)}
      size="sm"
      weight="semibold"
      color={liked ? "error" : "secondary"}
    />
  );
  // nobody to show at 0: the count likes too then, still its own button, as another tree would cut the animation
  const hasCountButton = Boolean(onCountPress);
  const hasLikes = count > 0;

  const heartButton = (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={t(liked ? "apiState.unlike" : "apiState.like")}
      accessibilityState={{ selected: liked }}
      hitSlop={hasCountButton ? { top: 14, bottom: 14, left: 14, right: 0 } : 8}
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
      {hasCountButton ? null : countText}
    </UIPressable>
  );

  if (!hasCountButton) return heartButton;
  return (
    <View style={styles.button}>
      {heartButton}
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={t("feed.likesCount", { count })}
        accessibilityElementsHidden={!hasLikes}
        importantForAccessibility={hasLikes ? "auto" : "no-hide-descendants"}
        // 5 on the heart's side, the gap: the heart keeps its own area
        hitSlop={{ top: 14, bottom: 14, left: 5, right: 12 }}
        onPress={hasLikes ? onCountPress : handlePress}
      >
        {countText}
      </UIPressable>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
  },
}));
