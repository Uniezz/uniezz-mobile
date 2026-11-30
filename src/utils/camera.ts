import {
  launchCameraAsync,
  requestCameraPermissionsAsync,
} from "expo-image-picker";
import { toast } from "sonner-native";
import type { PickedImage } from "@/@types";
import i18n from "@/internationalization";

// takes one photo with the camera, asking for its permission on first use; a refusal points to Settings
export const takePhoto = async (): Promise<PickedImage | null> => {
  const { granted } = await requestCameraPermissionsAsync();
  if (!granted) {
    toast.error(i18n.t("app.cameraDenied"));
    return null;
  }
  const result = await launchCameraAsync({
    mediaTypes: ["images"],
    quality: 0.8,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset
    ? { uri: asset.uri, mimeType: asset.mimeType, fileSize: asset.fileSize }
    : null;
};
