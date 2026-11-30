import {
  BottomSheetScrollView,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { DiscoverCard } from "@/@types";
import { InterestChips } from "@/components/profile";
import {
  UIBottomSheet,
  UIFadeScrollView,
  UIImage,
  UIPressable,
  UIText,
} from "@/ui";
import { discoverCardFacts, previewImages } from "@/utils";

type DiscoverDetailsSheetProps = {
  ref: Ref<BottomSheetModal>;
  card: DiscoverCard;
};

// everything the card holds in one place: name and facts, every photo, what the student is looking
// for, the bio and every interest
export const DiscoverDetailsSheet = ({
  ref,
  card,
}: DiscoverDetailsSheetProps) => {
  const { t } = useTranslation();
  return (
    <UIBottomSheet ref={ref}>
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.section}>
          <UIText size="lg" weight="bold" numberOfLines={2}>
            {card.student.firstName ?? t("apiState.student")}
          </UIText>
          <UIText size="body" weight="medium" color="soft">
            {discoverCardFacts(card, t)}
          </UIText>
        </View>
        {card.photos?.length ? (
          <UIFadeScrollView
            horizontal
            fadeColor="surface"
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.photos}
          >
            {card.photos.map((url, index, photos) => {
              const handlePhotoPress = () => previewImages(photos, index);
              return (
                <UIPressable
                  key={url}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={t("app.openImage")}
                  onPress={handlePhotoPress}
                >
                  <UIImage
                    source={{ uri: url }}
                    fallback={undefined}
                    contentFit="cover"
                    style={styles.photo}
                  />
                </UIPressable>
              );
            })}
          </UIFadeScrollView>
        ) : null}
        {card.intent ? (
          <View style={styles.section}>
            <UIText size="xs" weight="semibold" color="link">
              {t("connections.lookingFor")}
            </UIText>
            <UIText size="body" weight="semibold">
              {card.intent}
            </UIText>
          </View>
        ) : null}
        {card.bio ? (
          <UIText size="rg" color="soft" style={styles.bio}>
            {card.bio}
          </UIText>
        ) : null}
        {card.sharedInterests?.length ? (
          <View style={styles.section}>
            <UIText size="xs" weight="semibold" color="link">
              {t("connections.inCommon")}
            </UIText>
            <UIFadeScrollView
              horizontal
              fadeColor="surface"
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              contentContainerStyle={styles.chips}
            >
              <InterestChips interests={card.sharedInterests} />
            </UIFadeScrollView>
          </View>
        ) : null}
        {card.interests?.length ? (
          <View style={styles.section}>
            <UIText size="xs" weight="semibold" color="secondary">
              {t("connections.interests")}
            </UIText>
            <UIFadeScrollView
              horizontal
              fadeColor="surface"
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
              contentContainerStyle={styles.chips}
            >
              <InterestChips interests={card.interests} />
            </UIFadeScrollView>
          </View>
        ) : null}
      </BottomSheetScrollView>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: theme.vs(16),
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    paddingBottom: rt.insets.bottom + theme.vs(16),
  },
  section: { gap: theme.vs(6) },
  bio: { lineHeight: theme.vs(24) },
  // one row each that scrolls sideways, edge to edge in the sheet
  chipsScroll: { marginHorizontal: -theme.s(16) },
  chips: { paddingHorizontal: theme.s(16) },
  photos: { gap: theme.s(8), paddingHorizontal: theme.s(16) },
  // portrait thumbnails of every photo, side by side
  photo: {
    width: theme.s(120),
    height: theme.s(160),
    borderRadius: theme.vs(12),
  },
}));
