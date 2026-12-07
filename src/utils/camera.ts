import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  launchCameraAsync,
  requestCameraPermissionsAsync,
} from "expo-image-picker";
import { toast } from "sonner-native";
import type { PickedImage } from "@/@types";
import i18n from "@/internationalization";

// the system camera previews a selfie mirrored but saves it unmirrored; flip it back so it matches
// what the student saw, as Instagram and Telegram do.
// shortcut: the front camera is told by EXIF LensModel, which some Android cameras leave out; those stay unmirrored
const mirrorSelfie = async (uri: string) => {
  const context = ImageManipulator.manipulate(uri).flip("horizontal");
  try {
    const image = await context.renderAsync();
    try {
      return await image.saveAsync({ compress: 0.9, format: SaveFormat.JPEG });
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
};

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
    exif: true,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const lens: unknown = asset.exif?.LensModel;
  if (typeof lens === "string" && /front/i.test(lens)) {
    const { uri } = await mirrorSelfie(asset.uri);
    return { uri, mimeType: "image/jpeg", fileSize: null };
  }
  return { uri: asset.uri, mimeType: asset.mimeType, fileSize: asset.fileSize };
};
