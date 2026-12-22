import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type GestureResponderEvent,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { DiscoverCard as DiscoverCardData } from "@/@types";
import { InterestChips } from "@/components/profile";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";
import {
  Icon,
  UIIconButton,
  UIImage,
  UIPressable,
  UIStaffBadge,
  UIStudentName,
  UIText,
} from "@/ui";
import {
  atUsername,
  DISCOVER_ABOUT_BLUR,
  PROFILE_CAT,
  discoverCardFacts,
} from "@/utils";

type DiscoverCardProps = {
  card: DiscoverCardData;
  onReportPress: () => void;
  /** the star button beside the report flag; without it there is none */
  onSuperLikePress?: () => void;
  /** what a screen reader may do with the card, e.g. like or pass, read with its name */
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
};

// who the student is, as on Tinder: the photos fill the card, avatar first, a tap on the left or right
// half flips back or forward; first name and facts over the photo. After the photos, a last slide holds
// what they look for, their bio in full and their interests
export function DiscoverCard({
  card,
  onReportPress,
  onSuperLikePress,
  accessibilityActions,
  onAccessibilityAction,
}: DiscoverCardProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = card.photos ?? [];
  // the photos (the cat without any), then the about slide when there is something to say
  const hasAbout = Boolean(
    card.intent ||
    card.bio ||
    card.interests?.length ||
    card.sharedInterests?.length,
  );
  const slideCount = Math.max(photos.length, 1) + (hasAbout ? 1 : 0);
  const isAbout = hasAbout && photoIndex === slideCount - 1;
  const handlePreviousPress = () => setPhotoIndex((i) => Math.max(i - 1, 0));
  const handleNextPress = () =>
    setPhotoIndex((i) => Math.min(i + 1, slideCount - 1));
  const handleAboutPress = (event: GestureResponderEvent) =>
    event.nativeEvent.pageX < width / 2
      ? handlePreviousPress()
      : handleNextPress();

  const header = (
    <View style={styles.top}>
      {/* lets a tap on the name over the photo still flip it */}
      <View
        style={styles.facts}
        pointerEvents="none"
        accessible={Boolean(accessibilityActions)}
        accessibilityActions={accessibilityActions}
        onAccessibilityAction={onAccessibilityAction}
      >
        {card.superLiked ? (
          <View style={styles.name}>
            <Icon
              name="star-filled"
              size={16}
              uniProps={(theme) => ({ color: theme.colors.amber })}
            />
            <UIText size="sm" weight="semibold" color="amber">
              {t("connections.superLikedYou")}
            </UIText>
          </View>
        ) : null}
        <View style={styles.name}>
          <UIStudentName
            name={
              card.student.firstName ||
              atUsername(card.student) ||
              t("apiState.student")
            }
            look={card.student.style}
            size="lg"
            weight="bold"
            numberOfLines={1}
            style={styles.shrink}
          />
          <UIStaffBadge staff={card.student} />
          <VerifiedTick size="lg" />
        </View>
        <UIText size="body" weight="medium" color="soft">
          {discoverCardFacts(card, t)}
        </UIText>
      </View>
      {onSuperLikePress ? (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("connections.superLike")}
          onPress={onSuperLikePress}
        >
          <Icon
            name="star-filled"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.amber })}
          />
        </UIIconButton>
      ) : null}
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

  // the about slide has the room, so every interest shows, wrapping onto new lines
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
      <InterestChips interests={interests} appearance="glass" />
    </View>
  );

  const chips = (
    <>
      {card.sharedInterests?.length
        ? renderChips(t("connections.inCommon"), card.sharedInterests, true)
        : null}
      {card.interests?.length
        ? renderChips(t("connections.interests"), card.interests, false)
        : null}
    </>
  );

  const about = (
    <View style={styles.about(photos.length > 0)} pointerEvents="box-none">
      {/* the first photo, blurred and darkened behind the text; without photos, the plain surface */}
      {/* none: a tap goes through to the halves under it, which flip the slides */}
      {photos.length ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <UIImage
            source={{ uri: photos[0] }}
            fallback={undefined}
            contentFit="cover"
            blurRadius={DISCOVER_ABOUT_BLUR}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.aboutScrim} />
        </View>
      ) : null}
      {/* the interests right under the bio, scrolling when a full profile runs long; only the name
          stays at the bottom. The scroll covers the halves, so a tap on it flips the slides itself */}
      <ScrollView
        style={styles.aboutScroll}
        contentContainerStyle={styles.aboutContent}
        showsVerticalScrollIndicator={false}
      >
        <UIPressable
          accessible={false}
          onPress={handleAboutPress}
          style={styles.aboutText}
        >
          {card.intent ? (
            <View style={styles.section}>
              <UIText size="xs" weight="semibold" color="link">
                {t("connections.lookingFor")}
              </UIText>
              <UIText size="lg" weight="bold">
                {card.intent}
              </UIText>
            </View>
          ) : null}
          {card.bio ? (
            <UIText size="rg" color="soft" style={styles.bio}>
              {card.bio}
            </UIText>
          ) : null}
          {chips}
        </UIPressable>
      </ScrollView>
      {header}
    </View>
  );

  return (
    <View style={styles.card(photos.length > 0)}>
      {/* all stacked, only the current one shown, so a flip doesn't wait for a download */}
      {photos.length ? (
        photos.map((url, index) => (
          <UIImage
            key={url}
            source={{ uri: url }}
            fallback={undefined}
            contentFit="cover"
            // a GIF avatar plays only on its owner's profile
            autoplay={false}
            style={[
              StyleSheet.absoluteFill,
              styles.image(!isAbout && index === photoIndex),
            ]}
          />
        ))
      ) : (
        <UIImage
          source={PROFILE_CAT}
          fallback={undefined}
          // decoded at launch (app/_layout), so it is read from memory
          cachePolicy="memory"
          contentFit="contain"
          contentPosition="bottom"
          style={[StyleSheet.absoluteFill, styles.image(!isAbout)]}
        />
      )}
      {slideCount > 1 ? (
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
      ) : null}
      {isAbout ? (
        about
      ) : (
        <View
          style={photos.length ? styles.overlay : styles.plain}
          pointerEvents="box-none"
        >
          {header}
        </View>
      )}
      {/* last, so the about slide's background never covers them */}
      {slideCount > 1 ? (
        <View style={styles.bars} pointerEvents="none">
          {Array.from({ length: slideCount }, (_, index) => (
            <View key={index} style={styles.bar(index === photoIndex)} />
          ))}
        </View>
      ) : null}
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
  // without photos, the cat peeks up from the bottom edge over the same purple as its picture
  card: (hasPhotos: boolean) => ({
    // fills the space between the modes and the actions, so the screen fits without scrolling
    flex: 1,
    borderRadius: theme.vs(16),
    backgroundColor: hasPhotos ? theme.colors.surface : theme.colors.purple,
    // the photo runs to the card's rounded edge
    overflow: "hidden",
  }),
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  facts: { flex: 1, gap: theme.vs(2) },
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
  // without photos the name sits at the bottom, on the purple
  plain: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: theme.s(14),
  },
  // the last slide: what they look for and the bio at the top, the name at the bottom as on the photos
  about: (hasPhotos: boolean) => ({
    ...StyleSheet.absoluteFillObject,
    padding: theme.s(14),
    paddingTop: theme.vs(28),
    backgroundColor: hasPhotos ? theme.colors.ink : theme.colors.surface,
  }),
  aboutScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.ink70,
  },
  aboutScroll: { flex: 1, marginBottom: theme.vs(12) },
  // the tap area fills the slide even under a short bio, so a tap on the empty space below flips back too
  aboutContent: { flexGrow: 1 },
  aboutText: { flexGrow: 1, gap: theme.vs(16) },
  bio: { lineHeight: theme.vs(24) },
  section: { gap: theme.vs(6) },
}));
