import { useTranslation } from "react-i18next";
import { Modal } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet } from "react-native-unistyles";
import { scheduleOnRN } from "react-native-worklets";
import { Gallery, type VerticalPullOptions } from "react-native-zoom-toolkit";
import {
  closePhotoViewer,
  setPhotoViewerIndex,
  usePhotoViewerStore,
} from "@/store/photoViewerStore";
import { PHOTO_VIEWER_CLOSE_PULL } from "@/utils/photoViewer";
import { Icon } from "./icons";
import { UIImage } from "./UIImage";
import { UIPressable } from "./UIPressable";
import { UIText } from "./UIText";

// photos full screen: swipe between them, pinch or double-tap to zoom, pull to close.
// Mounted once at the root, opened with previewImages
export const UIPhotoViewer = () => {
  const { t } = useTranslation();
  const { urls, index } = usePhotoViewerStore();

  // a long enough pull down or up closes the viewer; the gallery moves the photo itself
  const handleVerticalPull = ({
    translateY,
    released,
  }: VerticalPullOptions) => {
    "worklet";
    if (released && Math.abs(translateY) > PHOTO_VIEWER_CLOSE_PULL) {
      scheduleOnRN(closePhotoViewer);
    }
  };

  const renderPhoto = (url: string) => (
    <UIImage
      source={{ uri: url }}
      fallback={undefined}
      contentFit="contain"
      style={styles.photo}
    />
  );

  return (
    <Modal
      visible={urls.length > 0}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={closePhotoViewer}
    >
      <GestureHandlerRootView style={styles.screen}>
        <Gallery
          data={urls}
          initialIndex={index}
          renderItem={renderPhoto}
          onIndexChange={setPhotoViewerIndex}
          onVerticalPull={handleVerticalPull}
        />
        {urls.length > 1 ? (
          <UIText size="sm" weight="semibold" style={styles.counter}>
            {`${index + 1} / ${urls.length}`}
          </UIText>
        ) : null}
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("app.close")}
          hitSlop={8}
          onPress={closePhotoViewer}
          style={styles.close}
        >
          <Icon name="x" size={22} />
        </UIPressable>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.ink,
  },
  photo: {
    width: rt.screen.width,
    height: rt.screen.height,
  },
  counter: {
    position: "absolute",
    top: rt.insets.top + theme.vs(14),
    alignSelf: "center",
  },
  close: {
    position: "absolute",
    top: rt.insets.top + theme.vs(8),
    right: theme.s(16),
    width: theme.vs(36),
    height: theme.vs(36),
    borderRadius: theme.vs(18),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink40,
  },
}));
