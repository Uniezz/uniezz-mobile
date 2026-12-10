import { usePostHog } from "posthog-react-native";
import {
  captureAction,
  MAX_POST_PHOTOS,
  moveItem,
  previewImages,
} from "@/utils";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View, type AccessibilityActionEvent } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable, {
  type SortableFlexDragEndParams,
} from "react-native-sortables";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { PickedImage } from "@/@types";
import { UIPressable, Icon, UIFadeScrollView, UISpinner, UIText } from "@/ui";
import { useHapticsStore } from "@/store/hapticsStore";
import { s } from "@/theme/scale";

type PostPhotosFieldProps = {
  value: PickedImage[];
  onChange: (photos: PickedImage[]) => void;
  /** the post is publishing: each photo shows a spinner while it uploads */
  isUploading?: boolean;
};

export const PostPhotosField = ({
  value,
  onChange,
  isUploading,
}: PostPhotosFieldProps) => {
  const { t } = useTranslation();
  const posthog = usePostHog();
  // the picker resolves a while after it closes, as it prepares the photos: the add tile spins meanwhile
  const [isPicking, setIsPicking] = useState(false);

  // any format and size goes: the upload converts and shrinks it to fit
  const addPhotos = (picked: PickedImage[]) => {
    const valid = picked.filter(
      (photo) => !value.some((existing) => existing.uri === photo.uri),
    );
    if (valid.length < picked.length) {
      captureAction(posthog, "post_photos", "validation_failed");
      toast.error(t("postComposer.duplicatePhoto"));
    }
    onChange([...value, ...valid].slice(0, MAX_POST_PHOTOS));
  };

  const handleAddPress = async () => {
    captureAction(posthog, "post_photos_pick", "attempted");
    setIsPicking(true);
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: MAX_POST_PHOTOS - value.length,
      quality: 0.8,
    })
      .catch((error: unknown) => {
        captureAction(posthog, "post_photos_pick", "failed");
        throw error;
      })
      .finally(() => setIsPicking(false));
    if (result.canceled) {
      captureAction(posthog, "post_photos_pick", "cancelled");
      return;
    }
    captureAction(posthog, "post_photos_pick", "succeeded");
    addPhotos(
      result.assets.map(({ uri, mimeType, fileSize }) => ({
        uri,
        mimeType,
        fileSize,
      })),
    );
  };

  const removePhoto = (uri: string) => {
    toast.dismiss();
    onChange(value.filter((photo) => photo.uri !== uri));
  };

  const uris = value.map((photo) => photo.uri);
  const handlePhotoPress = (index: number) => previewImages(uris, index);

  // photos keep the order of their uris: a drag or a screen reader's step moves them
  const reorder = (order: string[]) =>
    onChange(
      order.flatMap((uri) => value.filter((photo) => photo.uri === uri)),
    );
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
    fromIndex !== toIndex && reorder(order(uris));

  const renderPhoto = (photo: PickedImage, index: number) => {
    const handlePress = () => handlePhotoPress(index);
    const handleRemove = () => removePhoto(photo.uri);
    // a screen reader cannot drag, so each photo offers a step left or right
    const moveActions = isUploading
      ? undefined
      : [
          ...(index > 0
            ? [{ name: "left", label: t("students.movePhotoLeft") }]
            : []),
          ...(index < value.length - 1
            ? [{ name: "right", label: t("students.movePhotoRight") }]
            : []),
        ];
    const handleAccessibilityAction = ({
      nativeEvent,
    }: AccessibilityActionEvent) =>
      reorder(
        moveItem(uris, photo.uri, nativeEvent.actionName === "left" ? -1 : 1),
      );
    return (
      <UIPressable
        key={photo.uri}
        accessibilityRole="imagebutton"
        accessibilityLabel={t("app.openImage")}
        accessibilityActions={moveActions}
        onAccessibilityAction={handleAccessibilityAction}
        onPress={handlePress}
        style={styles.thumb}
      >
        <Image
          source={{ uri: photo.uri }}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          accessibilityLabel={t("postComposer.photoPreview")}
        />
        {isUploading ? <UISpinner cover /> : null}
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("postComposer.removePhoto")}
          onPress={handleRemove}
          hitSlop={6}
          style={styles.remove}
        >
          <Icon name="x" size={15} />
        </UIPressable>
      </UIPressable>
    );
  };

  return (
    <View style={styles.field}>
      <View style={styles.top}>
        <UIText size="sm" weight="semibold" color="soft">
          {t("postComposer.photos")}
        </UIText>
        <UIText size="xs" color="secondary">
          {value.length} / {MAX_POST_PHOTOS}
        </UIText>
      </View>
      <UIFadeScrollView
        scrollRef={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroller}
        contentContainerStyle={styles.row}
      >
        {value.length < MAX_POST_PHOTOS ? (
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={t("postComposer.addPhoto")}
            accessibilityState={{ disabled: isPicking, busy: isPicking }}
            disabled={isPicking}
            onPress={handleAddPress}
            style={styles.add}
          >
            {isPicking ? <UISpinner /> : <Icon name="plus" size={22} />}
          </UIPressable>
        ) : null}
        {value.length > 0 ? (
          <Sortable.Flex
            flexDirection="row"
            // one line inside the sideways scroll; it would wrap to the screen width otherwise
            flexWrap="nowrap"
            gap={s(8)}
            sortEnabled={!isUploading}
            scrollableRef={scrollRef}
            autoScrollDirection="horizontal"
            overDrag="horizontal"
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            {value.map(renderPhoto)}
          </Sortable.Flex>
        ) : null}
      </UIFadeScrollView>
      <UIText size="xs" color="secondary" style={styles.hint}>
        {t("postComposer.photosHint")}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.vs(8),
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: theme.s(4),
  },
  // bleeds past the page's side padding, so photos scroll to the screen edge instead of clipping 20pt in,
  // and 8pt up and down, so a photo lifted for dragging (10% larger) is not cut off
  scroller: {
    marginHorizontal: -theme.s(20),
    marginVertical: -theme.vs(8),
  },
  row: {
    gap: theme.s(8),
    paddingHorizontal: theme.s(20),
    paddingVertical: theme.vs(8),
  },
  add: {
    width: theme.vs(84),
    height: theme.vs(84),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.white12,
    backgroundColor: theme.colors.white3,
    alignItems: "center",
    justifyContent: "center",
  },
  thumb: {
    width: theme.vs(84),
    height: theme.vs(84),
    borderRadius: theme.vs(16),
    overflow: "hidden",
    backgroundColor: theme.colors.surface60,
  },
  remove: {
    position: "absolute",
    top: theme.vs(6),
    right: theme.s(6),
    width: theme.vs(22),
    height: theme.vs(22),
    borderRadius: theme.vs(11),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink70,
  },
  hint: {
    paddingHorizontal: theme.s(4),
  },
}));
