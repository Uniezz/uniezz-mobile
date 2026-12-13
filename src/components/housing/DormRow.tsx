import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Dorm } from "@/@types";
import { StudyRating } from "@/components/study";
import {
  Icon,
  UIGlass,
  UIImage,
  UIPressable,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import {
  DORM_ROW_UNIVERSITIES,
  dormPriceRange,
  formatCompactCount,
  UNIVERSITY_SHORT_NAMES,
} from "@/utils";

type DormRowProps = {
  dorm: Dorm;
  /** a tap opens the dorm's page; left out on that page */
  onPress?: (dorm: Dorm) => void;
};

// a dorm as the Nauka list shows it: its cover, name, address and price, and the students' average
export function DormRow({ dorm, onPress }: DormRowProps) {
  const { t } = useTranslation();
  const price = dormPriceRange(dorm, t);
  const hiddenUniversities =
    (dorm.universityIds?.length ?? 0) - DORM_ROW_UNIVERSITIES;
  const handlePress = () => onPress?.(dorm);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={dorm.name}
      onPress={handlePress}
      disabled={!onPress}
      style={styles.cell}
    >
      <UIGlass radius={16} style={styles.card}>
        <View style={styles.cover}>
          {dorm.coverUrl ? (
            <UIImage
              source={{ uri: dorm.coverUrl }}
              fallback={undefined}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <Icon
              name="map-pin"
              size={24}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
          )}
          {/* the photo's right edge melts into the card instead of ending in a line */}
          <View style={styles.fade} />
        </View>
        <View style={styles.body}>
          <View style={styles.text}>
            <UIText weight="semibold" numberOfLines={2}>
              {dorm.name}
            </UIText>
            {dorm.address ? (
              <UIText size="xs" color="secondary" numberOfLines={1}>
                {dorm.address}
              </UIText>
            ) : null}
            {/* the universities it is near, as a logo and the short code */}
            {dorm.universityIds?.length ? (
              <View style={styles.universities}>
                {dorm.universityIds
                  .slice(0, DORM_ROW_UNIVERSITIES)
                  .map((universityId) => (
                    <View key={universityId} style={styles.university}>
                      <UIUniversityLogo id={universityId} size="xxs" />
                      <UIText size="xs" color="secondary">
                        {UNIVERSITY_SHORT_NAMES[universityId] ??
                          universityId.toUpperCase()}
                      </UIText>
                    </View>
                  ))}
                {hiddenUniversities > 0 ? (
                  <UIText size="xs" color="secondary">
                    +{formatCompactCount(hiddenUniversities)}
                  </UIText>
                ) : null}
              </View>
            ) : null}
            {price ? (
              <UIText size="sm" weight="semibold" color="soft">
                {price}
              </UIText>
            ) : null}
          </View>
          <StudyRating
            key={dorm.id}
            rating={dorm.ratingAverage}
            ratingCount={dorm.ratingCount}
            isRatedByMe={(dorm.myRating ?? 0) > 0}
          />
        </View>
      </UIGlass>
    </UIPressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  cell: { paddingBottom: theme.vs(8) },
  // the photo runs to the card's left edge, top to bottom; the card's own corners round it
  card: {
    flexDirection: "row",
    minHeight: theme.vs(88),
  },
  cover: {
    width: theme.vs(108),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.white5,
  },
  // the card's colour (Android's opaque fill; iOS's glass is a shade darker, too close to see)
  fade: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: "45%",
    // wide and eased, through several stops, so the shade starts unnoticed instead of at a visible edge
    experimental_backgroundImage: `linear-gradient(to right, ${theme.colors.surface0}, ${theme.colors.surface0} 10%, ${theme.colors.surface60} 60%, ${theme.colors.surface85} 82%, ${theme.colors.surface})`,
  },
  body: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(12),
    paddingLeft: theme.s(8),
    paddingRight: theme.s(12),
  },
  text: { flex: 1, gap: theme.vs(3) },
  // a row that clips: a dorm near many universities keeps one line
  universities: {
    flexDirection: "row",
    gap: theme.s(8),
    overflow: "hidden",
  },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
}));
