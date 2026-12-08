import ExpoQuickLook from "@magrinj/expo-quick-look";
import { useTranslation } from "react-i18next";
import { LayoutChangeEvent, ScrollView } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { PickedImage } from "@/@types";
import { Icon, UIImage, UIPressable, UIText } from "@/ui";
import { CHAT_TRAY_TIMING, fileExtension, previewImages } from "@/utils";

type DraftPhotosProps = {
  photos: PickedImage[];
  onRemove: (uri: string) => void;
};

// photos and files picked for the next message, in a row above the composer: the photos first, then
// the files with their extension and name. A tap opens a photo full screen, a file in the system preview
export const DraftPhotos = ({ photos, onRemove }: DraftPhotosProps) => {
  const { t } = useTranslation();
  const uris = photos.filter(({ name }) => !name).map(({ uri }) => uri);
  // the row opens to its height with the first attachment and folds with the last, so the capsule
  // grows instead of jumping; a draft already holding attachments shows them at once on opening the chat
  const isShown = photos.length > 0;
  const height = useSharedValue(0);
  // a draft opened with attachments is unmeasured: its box takes the row's height in the first layout,
  // so the chat screen measures the composer with them and its thread does not jump a frame later
  const isMeasured = useSharedValue(!isShown);
  const boxStyle = useAnimatedStyle(() =>
    isMeasured.value ? { height: isShown ? height.value : 0 } : {},
  );
  // the row reports its height as it mounts with the first attachment; a box closed to 0 clips it,
  // and a wrapper growing inside it reported nothing
  const handleRowLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    height.set(isMeasured.get() ? withTiming(next, CHAT_TRAY_TIMING) : next);
    isMeasured.set(true);
  };
  // the x in a photo's or a file's corner
  const renderRemove = (uri: string, label: string) => (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onRemove(uri)}
      hitSlop={6}
      style={styles.remove}
    >
      <Icon name="x" size={14} />
    </UIPressable>
  );
  // the picked file is already on the phone: the system preview opens it without an upload
  const handleFilePress = (uri: string) =>
    ExpoQuickLook.previewFile({ uri, editingMode: "disabled" }).catch(() =>
      toast.error(t("apiState.error")),
    );

  return (
    <Animated.View style={[styles.box, boxStyle]}>
      {isShown ? (
        // no fade at its edges: an opaque fade shows as a grey block on the see-through glass, which
        // clips the row instead
        <ScrollView
          horizontal
          nestedScrollEnabled
          style={styles.scroll}
          onLayout={handleRowLayout}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.row}
        >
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
                // decoded once when picked: reopening the chat shows it at once, not blank while
                // the full photo is read from disk again
                cachePolicy="memory"
                accessibilityLabel={t("postComposer.photoPreview")}
                style={StyleSheet.absoluteFill}
              />
              {renderRemove(uri, t("postComposer.removePhoto"))}
            </UIPressable>
          ))}
          {photos
            .filter(({ name }) => name)
            .map(({ uri, name }) => (
              <UIPressable
                key={uri}
                accessibilityRole="button"
                accessibilityLabel={name}
                onPress={() => handleFilePress(uri)}
                style={[styles.thumb, styles.file]}
              >
                <UIText size="xs" weight="bold" style={styles.extension}>
                  {fileExtension(name) || "?"}
                </UIText>
                <UIText size="xs" color="soft" numberOfLines={2}>
                  {name}
                </UIText>
                {renderRemove(uri, t("app.remove"))}
              </UIPressable>
            ))}
        </ScrollView>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // clips the row while it opens or folds; the height comes from boxStyle
  box: {
    overflow: "hidden",
  },
  // the gap above the photos and a photo's height: a ScrollView takes no more than the room it gets, and
  // the closed box gives none, so it would mount at 0 and never open
  scroll: {
    flexShrink: 0,
    height: theme.vs(80),
  },
  // inside the composer's capsule, the first photo in line with its + button; the gap above the photos
  // is inside the row, so the row's own height includes it
  row: {
    paddingTop: theme.vs(8),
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
  // a card beside the photos: its extension in red as a course PDF's, the name under it, both from the
  // top left
  file: {
    width: theme.vs(96),
    padding: theme.s(8),
    gap: theme.vs(2),
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.white8,
  },
  extension: {
    color: theme.colors.red,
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
