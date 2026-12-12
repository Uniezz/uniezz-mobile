import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { DiscoverCard as DiscoverCardData } from "@/@types";
import { InterestChips } from "@/components/profile";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";
import {
  Icon,
  UIFadeScrollView,
  UIIconButton,
  UIImage,
  UIPressable,
  UIStaffBadge,
  UIText,
} from "@/ui";
import { PROFILE_CAT, discoverCardFacts } from "@/utils";

type DiscoverCardProps = {
  card: DiscoverCardData;
  onReportPress: () => void;
  /** opens everything the card has no room for */
  onDetailsPress: () => void;
};

// who the student is, as on Tinder: the photos fill the card, avatar first, a tap on the left or right
// half flips back or forward; first name, facts and interests over the photo, the rest in a sheet
export function DiscoverCard({
  card,
  onReportPress,
  onDetailsPress,
}: DiscoverCardProps) {
  const { t } = useTranslation();
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = card.photos ?? [];
  const handlePreviousPress = () => setPhotoIndex((i) => Math.max(i - 1, 0));
  const handleNextPress = () =>
    setPhotoIndex((i) => Math.min(i + 1, photos.length - 1));

  const header = (
    <View style={styles.top}>
      {/* lets a tap on the name over the photo still flip it */}
      <View style={styles.facts} pointerEvents="none">
        <View style={styles.name}>
          <UIText
            size="lg"
            weight="bold"
            numberOfLines={1}
            style={styles.shrink}
          >
            {card.student.firstName ?? t("apiState.student")}
          </UIText>
          <UIStaffBadge roles={card.student.roles} />
          <VerifiedTick size="lg" />
        </View>
        <UIText size="body" weight="medium" color="soft">
          {discoverCardFacts(card, t)}
        </UIText>
      </View>
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("connections.showMore")}
        onPress={onDetailsPress}
      >
        <Icon name="info" size={20} />
      </UIIconButton>
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("report.candidate")}
        onPress={onReportPress}
      >
        <Icon
          name="flag"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.red })}
        />
      </UIIconButton>
    </View>
  );

  // the interests stay one sideways row each, so the photo keeps most of the card
  const renderChips = (
    label: string,
    interests: string[],
    isShared: boolean,
  ) => (
    <View style={styles.section}>
      <UIText
        size="xs"
        weight="semibold"
        color={isShared ? "link" : "secondary"}
      >
        {label}
      </UIText>
      <UIFadeScrollView
        horizontal
        fadeColor="ink"
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        <InterestChips interests={interests} appearance="glass" />
      </UIFadeScrollView>
    </View>
  );

  const summary = (
    <View style={styles.summary} pointerEvents="box-none">
      {header}
      {card.sharedInterests?.length
        ? renderChips(t("connections.inCommon"), card.sharedInterests, true)
        : null}
      {card.interests?.length
        ? renderChips(t("connections.interests"), card.interests, false)
        : null}
    </View>
  );

  return (
    <View style={styles.card}>
      {photos.length ? (
        <View style={styles.photo}>
          {/* all stacked, only the current one shown, so a flip doesn't wait for a download */}
          {photos.map((url, index) => (
            <UIImage
              key={url}
              source={{ uri: url }}
              fallback={undefined}
              contentFit="cover"
              style={[
                StyleSheet.absoluteFill,
                styles.image(index === photoIndex),
              ]}
            />
          ))}
          <View style={styles.halves}>
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={t("postComposer.previousPhoto")}
              onPress={handlePreviousPress}
              style={styles.half}
            />
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={t("postComposer.nextPhoto")}
              onPress={handleNextPress}
              style={styles.half}
            />
          </View>
          {photos.length > 1 ? (
            <View style={styles.bars} pointerEvents="none">
              {photos.map((url, index) => (
                <View key={url} style={styles.bar(index === photoIndex)} />
              ))}
            </View>
          ) : null}
          <View style={styles.overlay} pointerEvents="box-none">
            {summary}
          </View>
        </View>
      ) : (
        <View style={styles.plain}>
          <UIImage
            source={PROFILE_CAT}
            fallback={undefined}
            contentFit="contain"
            contentPosition="bottom"
            style={StyleSheet.absoluteFill}
          />
          {summary}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // the name, with the staff role beside it when there is one
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  shrink: {
    flexShrink: 1,
  },
  card: {
    // fills the space between the modes and the actions, so the screen fits without scrolling
    flex: 1,
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.white10,
    backgroundColor: theme.colors.surface60,
    // the photo runs to the card's rounded edge
    overflow: "hidden",
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  facts: { flex: 1, gap: theme.vs(2) },
  photo: { flex: 1, backgroundColor: theme.colors.surface },
  image: (isCurrent: boolean) => ({ opacity: isCurrent ? 1 : 0 }),
  halves: { ...StyleSheet.absoluteFillObject, flexDirection: "row" },
  half: { flex: 1 },
  bars: {
    position: "absolute",
    top: theme.vs(8),
    left: theme.s(10),
    right: theme.s(10),
    flexDirection: "row",
    gap: theme.s(4),
  },
  bar: (isCurrent: boolean) => ({
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: isCurrent ? theme.colors.white : theme.colors.white40,
  }),
  // darkens the photo's bottom so the name reads on any picture
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: theme.s(14),
    paddingTop: theme.vs(40),
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.ink0}, ${theme.colors.ink70})`,
  },
  // without photos the summary sits at the bottom, where it is over a photo
  // the cat peeks up from the bottom edge, over the same purple as its picture
  plain: {
    flex: 1,
    justifyContent: "flex-end",
    padding: theme.s(14),
    backgroundColor: theme.colors.purple,
  },
  summary: { gap: theme.vs(12) },
  section: { gap: theme.vs(6) },
  // one row that scrolls sideways, edge to edge in the card
  chipsScroll: { marginHorizontal: -theme.s(14) },
  chips: { paddingHorizontal: theme.s(14) },
}));
