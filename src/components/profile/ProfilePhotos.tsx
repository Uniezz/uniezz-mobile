import { useTranslation } from "react-i18next";
import * as Haptics from "expo-haptics";
import { View } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable, {
  type SortableFlexDragEndParams,
} from "react-native-sortables";
import { StyleSheet } from "react-native-unistyles";
import type { ProfileGalleryPhoto } from "@/@types";
import {
  Icon,
  UIFadeScrollView,
  UIImage,
  UIPhotoSourceMenu,
  UISpinner,
  UIText,
} from "@/ui";
import { useHapticsStore } from "@/store/hapticsStore";
import { s } from "@/theme/scale";
import { MAX_PROFILE_PHOTOS, moveItem, previewImages } from "@/utils";
import { ProfilePhotoTile } from "./ProfilePhotoTile";

type ProfilePhotosProps = {
  photos: ProfileGalleryPhoto[];
  /** shows an add tile while there is room, for the own profile */
  onAddPress?: () => void;
  /** the add tile's Take photo, beside the library */
  onCameraPress?: () => void;
  isAdding?: boolean;
  /** picked photos still uploading: shown after the others, each with a spinner */
  pendingUris?: string[];
  /** shows a remove button on every photo with an id */
  onRemovePress?: (id: string) => void;
  /** the photo being removed: it spins and its remove button hides */
  removingId?: string;
  /** lets the photos with an id be dragged into a new order, for the own profile; gets their ids */
  onReorder?: (ids: string[]) => void;
};

// the profile's photos in a row, the avatar first; a tap opens them full screen
export const ProfilePhotos = ({
  photos,
  onAddPress,
  onCameraPress,
  isAdding,
  pendingUris = [],
  onRemovePress,
  removingId,
  onReorder,
}: ProfilePhotosProps) => {
  const { t } = useTranslation();
  const urls = photos.map((photo) => photo.url);
  const handlePhotoPress = (index: number) => previewImages(urls, index);
  // the avatar stays first; the others can move
  const fixed = photos.filter((photo) => !photo.id);
  const movable = photos.filter(
    (photo): photo is Required<ProfileGalleryPhoto> => Boolean(photo.id),
  );
  const movableIds = movable.map((photo) => photo.id);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const handleDragStart = () => {
    if (useHapticsStore.getState().enabled)
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };
  const handleDragEnd = ({
    fromIndex,
    toIndex,
    order,
  }: SortableFlexDragEndParams) =>
    fromIndex !== toIndex && onReorder?.(order(movableIds));
  const renderPhoto = ({ url, id }: ProfileGalleryPhoto) => {
    const index = photos.findIndex((photo) => photo.url === url);
    const movableIndex = id ? movableIds.indexOf(id) : -1;
    const handlePress = () => handlePhotoPress(index);
    const handleRemove = () => id && onRemovePress?.(id);
    const handleMove = (step: number) =>
      id && onReorder?.(moveItem(movableIds, id, step));
    return (
      <ProfilePhotoTile
        key={url}
        url={url}
        onPress={handlePress}
        onRemove={onRemovePress && id ? handleRemove : undefined}
        isRemoving={id !== undefined && id === removingId}
        onMove={onReorder && id ? handleMove : undefined}
        canMoveLeft={movableIndex > 0}
        canMoveRight={movableIndex < movableIds.length - 1}
      />
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.top}>
        <UIText size="md" weight="semibold">
          {t("students.photos")}
        </UIText>
        {onAddPress ? (
          <UIText size="xs" color="secondary">
            {photos.length} / {MAX_PROFILE_PHOTOS}
          </UIText>
        ) : null}
      </View>
      <UIFadeScrollView
        scrollRef={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroller}
        contentContainerStyle={styles.row}
      >
        {fixed.map(renderPhoto)}
        {onReorder && movable.length > 0 ? (
          <Sortable.Flex
            flexDirection="row"
            // one line inside the sideways scroll; it would wrap to the screen width otherwise
            flexWrap="nowrap"
            gap={s(8)}
            scrollableRef={scrollRef}
            autoScrollDirection="horizontal"
            overDrag="horizontal"
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            {movable.map(renderPhoto)}
          </Sortable.Flex>
        ) : (
          movable.map(renderPhoto)
        )}
        {pendingUris.map((uri) => (
          <View key={uri} style={styles.thumb}>
            <UIImage
              source={{ uri }}
              fallback={undefined}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
            <UISpinner cover />
          </View>
        ))}
        {onAddPress &&
        onCameraPress &&
        photos.length + pendingUris.length < MAX_PROFILE_PHOTOS ? (
          <UIPhotoSourceMenu
            onLibraryPress={onAddPress}
            onCameraPress={onCameraPress}
            isDisabled={isAdding}
          >
            <View
              accessibilityRole="button"
              accessibilityLabel={t("postComposer.addPhoto")}
              accessibilityState={{ disabled: isAdding, busy: isAdding }}
              style={styles.add}
            >
              {isAdding ? <UISpinner /> : <Icon name="plus" size={22} />}
            </View>
          </UIPhotoSourceMenu>
        ) : null}
      </UIFadeScrollView>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  section: {
    gap: theme.vs(12),
  },
  // the title and the count stay 16pt from the screen edges, like the text above
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.s(12),
  },
  // bleeds past the page's 4pt side padding, so photos scroll to the screen edge instead of clipping,
  // and 8pt up and down, so a photo lifted for dragging (10% larger) is not cut off
  scroller: {
    marginHorizontal: -theme.s(4),
    marginVertical: -theme.vs(8),
  },
  row: {
    gap: theme.s(8),
    paddingHorizontal: theme.s(4),
    paddingVertical: theme.vs(8),
  },
  thumb: {
    width: theme.vs(96),
    height: theme.vs(128),
    borderRadius: theme.vs(16),
    overflow: "hidden",
    backgroundColor: theme.colors.surface60,
  },
  add: {
    width: theme.vs(96),
    height: theme.vs(128),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.white12,
    backgroundColor: theme.colors.white3,
    alignItems: "center",
    justifyContent: "center",
  },
}));
