import { CameraView } from "expo-camera";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { type LayoutChangeEvent, Modal, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { PickedImage } from "@/@types";
import { Icon, UIIconButton, UIPressable, UIText } from "@/ui";
import { cropPhoto, frameCropRect, studentIdFrame } from "@/utils";

type Frame = ReturnType<typeof studentIdFrame>;

type StudentIdCameraProps = {
  side: "front" | "back";
  isVisible: boolean;
  onCapture: (image: PickedImage) => void;
  onClose: () => void;
};

// a full-screen camera with a card-shaped frame: the student lines the ID up with its corners, and the photo
// is cut to the frame, so the moderator sees the card and not the desk. The camera permission is asked
// before this opens
export const StudentIdCamera = ({
  side,
  isVisible,
  onCapture,
  onClose,
}: StudentIdCameraProps) => {
  const { t } = useTranslation();
  const cameraRef = useRef<CameraView>(null);
  const [view, setView] = useState<{ width: number; height: number }>();
  const [isTaking, setIsTaking] = useState(false);
  const frame = view ? studentIdFrame(view) : undefined;

  const handleLayout = ({ nativeEvent }: LayoutChangeEvent) =>
    setView(nativeEvent.layout);
  const handleShutterPress = async () => {
    if (!view || !frame || isTaking) return;
    setIsTaking(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 1 });
      if (!photo) return;
      onCapture(await cropPhoto(photo.uri, frameCropRect(photo, view, frame)));
    } catch {
      toast.error(t("apiState.error"));
    } finally {
      setIsTaking(false);
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.page} onLayout={handleLayout}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
        {frame ? <FrameOverlay frame={frame} /> : null}
        {frame ? (
          <View
            style={styles.texts(frame, view?.height ?? 0)}
            pointerEvents="none"
          >
            <UIText weight="bold" size="lg">
              {t(side === "front" ? "verify.frontTitle" : "verify.backTitle")}
            </UIText>
            <UIText size="sm" color="soft" style={styles.center}>
              {t("verify.cameraHint")}
            </UIText>
          </View>
        ) : null}
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("app.close")}
          onPress={onClose}
          style={styles.close}
        >
          <Icon name="x" size={24} />
        </UIIconButton>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("verify.takePhoto")}
          onPress={handleShutterPress}
          disabled={isTaking}
          style={styles.shutter}
        >
          <View style={styles.shutterInner(isTaking)} />
        </UIPressable>
      </View>
    </Modal>
  );
};

// the dimmed camera around the card frame, and the frame's four white corners
const FrameOverlay = ({ frame }: { frame: Frame }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <View style={styles.dimTop(frame)} />
    <View style={styles.dimBottom(frame)} />
    <View style={styles.dimLeft(frame)} />
    <View style={styles.dimRight(frame)} />
    <View style={styles.frame(frame)}>
      <View style={[styles.corner, styles.topLeft]} />
      <View style={[styles.corner, styles.topRight]} />
      <View style={[styles.corner, styles.bottomLeft]} />
      <View style={[styles.corner, styles.bottomRight]} />
    </View>
  </View>
);

const styles = StyleSheet.create((theme, rt) => ({
  page: {
    flex: 1,
    backgroundColor: theme.colors.ink,
  },
  camera: StyleSheet.absoluteFillObject,
  dimTop: (frame: Frame) => ({
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: frame.y,
    backgroundColor: theme.colors.ink70,
  }),
  dimBottom: (frame: Frame) => ({
    position: "absolute",
    top: frame.y + frame.height,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.ink70,
  }),
  dimLeft: (frame: Frame) => ({
    position: "absolute",
    top: frame.y,
    left: 0,
    width: frame.x,
    height: frame.height,
    backgroundColor: theme.colors.ink70,
  }),
  dimRight: (frame: Frame) => ({
    position: "absolute",
    top: frame.y,
    right: 0,
    width: frame.x,
    height: frame.height,
    backgroundColor: theme.colors.ink70,
  }),
  frame: (frame: Frame) => ({
    position: "absolute",
    top: frame.y,
    left: frame.x,
    width: frame.width,
    height: frame.height,
  }),
  corner: {
    position: "absolute",
    width: theme.vs(28),
    height: theme.vs(28),
    borderColor: theme.colors.white,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: theme.vs(14),
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: theme.vs(14),
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: theme.vs(14),
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: theme.vs(14),
  },
  // the side and the hint, just above the frame
  texts: (frame: Frame, viewHeight: number) => ({
    position: "absolute",
    left: frame.x,
    right: frame.x,
    bottom: viewHeight - frame.y + theme.vs(20),
    alignItems: "center",
    gap: theme.vs(6),
  }),
  center: {
    textAlign: "center",
  },
  close: {
    position: "absolute",
    top: rt.insets.top + theme.vs(8),
    left: theme.s(16),
  },
  shutter: {
    position: "absolute",
    bottom: rt.insets.bottom + theme.vs(28),
    alignSelf: "center",
    width: theme.vs(76),
    height: theme.vs(76),
    borderRadius: theme.vs(38),
    borderWidth: 4,
    borderColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: (isTaking: boolean) => ({
    width: theme.vs(60),
    height: theme.vs(60),
    borderRadius: theme.vs(30),
    backgroundColor: isTaking ? theme.colors.white40 : theme.colors.white,
  }),
}));
