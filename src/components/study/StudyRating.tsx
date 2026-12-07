import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIRollingNumber, UIText } from "@/ui";
import {
  RATING_APPEAR,
  RATING_DISAPPEAR,
  RATING_ICON_SIZE,
  RATING_STAR_FADE,
  formatCompactCount,
} from "@/utils";

type StudyRatingProps = {
  /** average from 1 to 5; 0 means nobody rated yet */
  rating: number;
  ratingCount: number;
  /** the student rated it: the average shows bright with a star, else muted until they do */
  isRatedByMe: boolean;
};

// the right side of a course or professor card: the average over the number of ratings
export function StudyRating({
  rating,
  ratingCount,
  isRatedByMe,
}: StudyRatingProps) {
  const { t } = useTranslation();

  // the first average, or your first star, fades in when it arrives; a card that first shows it stays still
  return (
    <LayoutAnimationConfig skipEntering>
      <View
        style={styles.box}
        accessible
        accessibilityLabel={
          ratingCount
            ? t("study.ratingLabel", {
                rating: rating.toFixed(1),
                count: ratingCount,
              })
            : t("study.noRatings")
        }
      >
        {ratingCount ? (
          <Animated.View
            key="average"
            entering={RATING_APPEAR}
            exiting={RATING_DISAPPEAR}
            style={styles.rating}
          >
            <View style={styles.average}>
              {/* always mounted and only faded: mounting it would shift the number and fly the star */}
              <Animated.View style={styles.starBox(isRatedByMe)}>
                <Icon
                  name="star-filled"
                  size={RATING_ICON_SIZE.average}
                  uniProps={(theme) => ({ color: theme.colors.amber })}
                />
              </Animated.View>
              <UIRollingNumber
                value={rating.toFixed(1)}
                size="lg"
                weight="bold"
                style={styles.value(isRatedByMe)}
              />
            </View>
            <UIRollingNumber
              value={t("study.ratingsCount", {
                count: ratingCount,
                value: formatCompactCount(ratingCount),
              })}
              size="xs"
              color="secondary"
            />
          </Animated.View>
        ) : (
          <Animated.View
            key="empty"
            entering={RATING_APPEAR}
            exiting={RATING_DISAPPEAR}
          >
            <UIText size="xs" color="secondary" style={styles.empty}>
              {t("study.noRatings")}
            </UIText>
          </Animated.View>
        )}
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create((theme) => ({
  // centred in the card's height; one fixed box for both states, the average's two lines tall, so
  // the first rating does not push the text beside it
  box: {
    alignSelf: "center",
    alignItems: "flex-end",
    justifyContent: "center",
    width: theme.s(80),
    minHeight: theme.vs(44),
  },
  rating: { alignItems: "flex-end", gap: theme.vs(2) },
  // a long translation, such as German, wraps inside the box instead of widening it
  empty: { textAlign: "right" },
  average: { flexDirection: "row", alignItems: "center", gap: theme.s(4) },
  starBox: (isRatedByMe: boolean) => ({
    opacity: isRatedByMe ? 1 : 0,
    transitionProperty: "opacity",
    transitionDuration: RATING_STAR_FADE,
  }),
  value: (isRatedByMe: boolean) => ({
    color: isRatedByMe ? theme.colors.white : theme.colors.white40,
  }),
}));
