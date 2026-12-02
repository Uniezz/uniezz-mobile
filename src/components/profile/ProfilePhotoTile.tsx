import { useTranslation } from "react-i18next";
import type { AccessibilityActionEvent } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIImage, UIPressable, UISpinner } from "@/ui";

type ProfilePhotoTileProps = {
  url: string;
  onPress: () => void;
  /** shows a remove button */
  onRemove?: () => void;
  /** spins in place of the remove button */
  isRemoving?: boolean;
  /** a screen reader's step left (-1) or right (1); leave out for a photo that cannot move */
  onMove?: (step: number) => void;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
};

// one photo in the profile row: a tap opens it, the corner button removes it
export const ProfilePhotoTile = ({
  url,
  onPress,
  onRemove,
  isRemoving,
  onMove,
  canMoveLeft,
  canMoveRight,
}: ProfilePhotoTileProps) => {
  const { t } = useTranslation();
  // a screen reader cannot drag, so a movable photo offers a step left or right
  const moveActions = onMove
    ? [
        ...(canMoveLeft
          ? [{ name: "left", label: t("students.movePhotoLeft") }]
          : []),
        ...(canMoveRight
          ? [{ name: "right", label: t("students.movePhotoRight") }]
          : []),
      ]
    : undefined;
  const handleAccessibilityAction = ({
    nativeEvent,
  }: AccessibilityActionEvent) =>
    onMove?.(nativeEvent.actionName === "left" ? -1 : 1);

  return (
    <UIPressable
      accessibilityRole="imagebutton"
      accessibilityLabel={t("app.openImage")}
      accessibilityActions={moveActions}
      onAccessibilityAction={handleAccessibilityAction}
      onPress={onPress}
      style={styles.thumb}
    >
      <UIImage
        source={{ uri: url }}
        fallback={undefined}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
      />
      {isRemoving ? (
        <UISpinner cover />
      ) : onRemove ? (
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("postComposer.removePhoto")}
          onPress={onRemove}
          hitSlop={6}
          style={styles.remove}
        >
          <Icon name="x" size={13} />
        </UIPressable>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  thumb: {
    width: theme.vs(96),
    height: theme.vs(128),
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
}));
