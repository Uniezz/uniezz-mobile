import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { CourseFile } from "@/@types";
import { UIImage, UIPressable, UISpinner, UIText } from "@/ui";
import { FILE_TYPES, STUDY_IMAGE_URL } from "@/utils";

type CourseFileTileProps = {
  file: CourseFile;
  onPress: () => void;
  /** the file is downloading for its preview: a spinner covers it, and taps wait */
  isLoading: boolean;
  /** over the preview's corner, e.g. send to chat and delete for the student's own file */
  actions?: ReactNode;
};

// one file in the course's two-column grid: a photo shows itself, a PDF its label, with the type on top
export function CourseFileTile({
  file,
  onPress,
  isLoading,
  actions,
}: CourseFileTileProps) {
  const { t } = useTranslation();
  const isImage = file.url !== null && STUDY_IMAGE_URL.test(file.url);

  return (
    <View style={styles.tile}>
      <View style={styles.previewBox}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={`${file.title}, ${t(FILE_TYPES[file.type])}`}
          accessibilityState={{ busy: isLoading }}
          disabled={isLoading}
          onPress={onPress}
          style={styles.preview}
        >
          {isImage ? (
            <UIImage
              source={{ uri: file.url ?? undefined }}
              fallback={undefined}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <UIText size="lg" weight="bold" style={styles.pdf}>
              PDF
            </UIText>
          )}
          <View style={styles.type}>
            <UIText size="xs" weight="semibold">
              {t(FILE_TYPES[file.type])}
            </UIText>
          </View>
          {isLoading ? <UISpinner cover /> : null}
        </UIPressable>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
      <UIText size="sm" weight="semibold" numberOfLines={2}>
        {file.title}
      </UIText>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // half the row, less half the gap between the columns
  tile: {
    width: "48%",
    gap: theme.vs(8),
  },
  previewBox: {
    aspectRatio: 4 / 3,
  },
  preview: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.vs(14),
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.white5,
  },
  pdf: {
    color: theme.colors.red,
    letterSpacing: 1,
  },
  type: {
    position: "absolute",
    top: theme.vs(8),
    left: theme.s(8),
    paddingVertical: theme.vs(3),
    paddingHorizontal: theme.s(8),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.ink50,
  },
  // over the preview's bottom right corner
  actions: {
    position: "absolute",
    right: theme.s(4),
    bottom: theme.vs(4),
    flexDirection: "row",
    gap: theme.s(4),
  },
}));
