import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { PickedImage } from "@/@types";
import { Icon, UIFadeScrollView, UIImage, UIPressable, UIText } from "@/ui";
import { fileExtension, previewImages } from "@/utils";

type DraftPhotosProps = {
  photos: PickedImage[];
  onRemove: (uri: string) => void;
};

// photos and files picked for the next message, in a row above the composer; a tap opens the photos
// full screen, a file shows its extension and name
export const DraftPhotos = ({ photos, onRemove }: DraftPhotosProps) => {
  const { t } = useTranslation();
  const uris = photos.filter(({ name }) => !name).map(({ uri }) => uri);

  return (
    // fades at an edge while more photos hide past it, as the post photos row
    <UIFadeScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
    >
      {photos
        .filter(({ name }) => name)
        .map(({ uri, name }) => (
          <View key={uri} style={[styles.thumb, styles.file]}>
            <UIText size="xs" weight="bold">
              {fileExtension(name) || "?"}
            </UIText>
            <UIText size="xs" color="soft" numberOfLines={2}>
              {name}
            </UIText>
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={t("app.remove")}
              onPress={() => onRemove(uri)}
              hitSlop={6}
              style={styles.remove}
            >
              <Icon name="x" size={14} />
            </UIPressable>
          </View>
        ))}
      {uris.map((uri, index) => (
        <UIPressable
          key={uri}
          accessibilityRole="imagebutton"
          accessibilityLabel={t("app.openImage")}
          onPress={() => previewImages(uris, index)}
          style={styles.thumb}
        >
          <UIImage
            source={{ uri }}
            fallback={undefined}
            contentFit="cover"
            accessibilityLabel={t("postComposer.photoPreview")}
            style={StyleSheet.absoluteFill}
          />
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={t("postComposer.removePhoto")}
            onPress={() => onRemove(uri)}
            hitSlop={6}
            style={styles.remove}
          >
            <Icon name="x" size={14} />
          </UIPressable>
        </UIPressable>
      ))}
    </UIFadeScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  // inside the composer's capsule, the first photo in line with its + button
  row: {
    gap: theme.s(8),
    paddingHorizontal: theme.vs(5),
  },
  thumb: {
    width: theme.vs(72),
    height: theme.vs(72),
    borderRadius: theme.vs(12),
    overflow: "hidden",
    backgroundColor: theme.colors.surface60,
  },
  file: {
    width: theme.vs(96),
    padding: theme.s(8),
    justifyContent: "flex-end",
    gap: theme.vs(2),
  },
  remove: {
    position: "absolute",
    top: theme.vs(4),
    right: theme.s(4),
    width: theme.vs(20),
    height: theme.vs(20),
    borderRadius: theme.vs(10),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink70,
  },
}));
