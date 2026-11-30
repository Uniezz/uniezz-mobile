import { MenuView, type NativeActionEvent } from "@react-native-menu/menu";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

type UIPhotoSourceMenuProps = {
  onLibraryPress: () => void;
  onCameraPress: () => void;
  isDisabled?: boolean;
  /** the button drawn under the menu, which takes the tap itself */
  children: ReactNode;
};

// a tap asks where a photo comes from: the library or the camera
export const UIPhotoSourceMenu = ({
  onLibraryPress,
  onCameraPress,
  isDisabled,
  children,
}: UIPhotoSourceMenuProps) => {
  const { t } = useTranslation();
  const handleAction = ({ nativeEvent }: NativeActionEvent) =>
    nativeEvent.event === "camera" ? onCameraPress() : onLibraryPress();

  if (isDisabled) return children;
  return (
    <MenuView
      actions={[
        { id: "library", title: t("app.photoLibrary") },
        { id: "camera", title: t("app.takePhoto") },
      ]}
      onPressAction={handleAction}
    >
      <View pointerEvents="none">{children}</View>
    </MenuView>
  );
};
