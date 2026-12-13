import ExpoQuickLook from "@magrinj/expo-quick-look";
import { getDocumentAsync } from "expo-document-picker";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { PickedFile } from "@/@types";
import {
  Icon,
  UIFilterRow,
  UIIconButton,
  UIPressable,
  UISpinner,
  UIText,
} from "@/ui";
import {
  previewImages,
  MAX_COURSE_MATERIALS,
  COURSE_MATERIAL_TYPES,
  takePhoto,
} from "@/utils";
import { CourseFileTile } from "./CourseFileTile";

type CourseMaterialsPickerProps = {
  value: PickedFile[];
  onChange: (materials: PickedFile[]) => void;
  /** the picked files are uploading: their tiles spin and stay */
  isUploading?: boolean;
  disabled?: boolean;
  hasError?: boolean;
};

// picked course files as the course page shows them, and the chat's three ways to add more
export function CourseMaterialsPicker({
  value,
  onChange,
  isUploading,
  disabled,
  hasError,
}: CourseMaterialsPickerProps) {
  const { t, i18n } = useTranslation();
  // a picker resolves a while after it closes, as it prepares the files: its tile spins meanwhile
  const [openingId, setOpeningId] = useState<string | null>(null);
  const add = (picked: PickedFile[]) =>
    onChange([...value, ...picked].slice(0, MAX_COURSE_MATERIALS));
  const withOpening = (id: string, pick: () => Promise<void>) => async () => {
    setOpeningId(id);
    try {
      await pick();
    } finally {
      setOpeningId(null);
    }
  };
  // a photo of notes or a board, named by when it was taken
  const photoName = () =>
    `${t("study.notesPhoto")} ${new Intl.DateTimeFormat(i18n.resolvedLanguage, {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date())}`;
  const handleFilePress = withOpening("file", async () => {
    const result = await getDocumentAsync({
      type: COURSE_MATERIAL_TYPES,
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    add(
      result.assets.map(({ uri, name, mimeType, size }) => ({
        uri,
        name,
        mimeType,
        fileSize: size,
      })),
    );
  });
  const handleCameraPress = withOpening("camera", async () => {
    const photo = await takePhoto();
    if (photo) add([{ ...photo, name: photoName() }]);
  });
  // photos of notes already in the gallery, several at once
  const handleGalleryPress = withOpening("gallery", async () => {
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: MAX_COURSE_MATERIALS - value.length,
      quality: 0.8,
    });
    if (result.canceled) return;
    add(
      result.assets.map(({ uri, fileName, mimeType, fileSize }) => ({
        uri,
        name: fileName ?? photoName(),
        mimeType,
        fileSize,
      })),
    );
  });
  const isPickDisabled = disabled || openingId !== null;
  // picked photos open in the viewer, swiping through each other; a PDF in the system preview
  const imageUris = value.flatMap(({ uri, mimeType }) =>
    mimeType?.startsWith("image/") ? [uri] : [],
  );

  return (
    <View style={styles.group}>
      {/* picked files scroll sideways, so the choices below stay in view */}
      <UIFilterRow label={t("study.materials")}>
        {value.map((material) => {
          const handlePreviewPress = () =>
            material.mimeType?.startsWith("image/")
              ? previewImages(imageUris, imageUris.indexOf(material.uri))
              : ExpoQuickLook.previewFile({
                  uri: material.uri,
                  editingMode: "disabled",
                }).catch(() => toast.error(t("apiState.error")));
          const handleRemovePress = () =>
            onChange(value.filter((item) => item.uri !== material.uri));
          // the type is picked once, for all of them
          const preview = { title: material.name, url: material.uri };
          return (
            <CourseFileTile
              key={material.uri}
              file={preview}
              isImage={material.mimeType?.startsWith("image/")}
              isLoading={isUploading}
              onPress={handlePreviewPress}
              isActionsOnTop
              layout="row"
              actions={
                <UIIconButton
                  accessibilityRole="button"
                  accessibilityLabel={t("study.removeMaterial")}
                  size="sm"
                  glass
                  disabled={isUploading}
                  onPress={handleRemovePress}
                >
                  <Icon name="x" size={16} />
                </UIIconButton>
              }
            />
          );
        })}
      </UIFilterRow>
      {value.length < MAX_COURSE_MATERIALS ? (
        // the same choices as the chat's attach tray
        <View style={styles.pickRow}>
          <UIPressable
            accessibilityRole="button"
            accessibilityState={{ busy: openingId === "gallery" }}
            disabled={isPickDisabled}
            onPress={handleGalleryPress}
            style={styles.pickTile(!!disabled)}
          >
            <View style={styles.pickIcon}>
              <Icon
                name="image"
                size={20}
                uniProps={(theme) => ({ color: theme.colors.lavender })}
              />
              {openingId === "gallery" ? <UISpinner cover /> : null}
            </View>
            <UIText size="xs" color="soft">
              {t("chat.photo")}
            </UIText>
          </UIPressable>
          <UIPressable
            accessibilityRole="button"
            accessibilityState={{ busy: openingId === "camera" }}
            disabled={isPickDisabled}
            onPress={handleCameraPress}
            style={styles.pickTile(!!disabled)}
          >
            <View style={styles.pickIcon}>
              <Icon
                name="camera"
                size={20}
                uniProps={(theme) => ({ color: theme.colors.lavender })}
              />
              {openingId === "camera" ? <UISpinner cover /> : null}
            </View>
            <UIText size="xs" color="soft">
              {t("app.takePhoto")}
            </UIText>
          </UIPressable>
          <UIPressable
            accessibilityRole="button"
            accessibilityState={{ busy: openingId === "file" }}
            disabled={isPickDisabled}
            onPress={handleFilePress}
            style={styles.pickTile(!!disabled)}
          >
            <View style={styles.pickIcon}>
              <Icon
                name="file-check"
                size={20}
                uniProps={(theme) => ({ color: theme.colors.red })}
              />
              {openingId === "file" ? <UISpinner cover /> : null}
            </View>
            <UIText size="xs" color="soft">
              {t("chat.file")}
            </UIText>
          </UIPressable>
        </View>
      ) : null}
      <UIText size="xs" color={hasError ? "error" : "secondary"}>
        {t("study.materialsHint")}
      </UIText>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: {
    gap: theme.vs(8),
  },
  // three equal tiles, as in the chat's attach tray
  pickRow: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  pickTile: (isDisabled: boolean) => ({
    flex: 1,
    alignItems: "center",
    gap: theme.vs(6),
    paddingVertical: theme.vs(12),
    borderRadius: theme.vs(14),
    backgroundColor: theme.colors.white5,
    opacity: isDisabled ? 0.4 : 1,
  }),
  // round, so the spinner's dimming cover is round too
  pickIcon: {
    overflow: "hidden",
    width: theme.vs(44),
    height: theme.vs(44),
    borderRadius: theme.vs(22),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.white8,
  },
}));
