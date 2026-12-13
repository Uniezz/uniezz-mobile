import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import type { CourseFile, CourseFileType } from "@/@types";
import { UIImage, UIPressable, UISpinner, UIText } from "@/ui";
import { FILE_TYPES, STUDY_IMAGE_URL } from "@/utils";

type CourseFileTileProps = {
  /** a course's file, or a picked one before the upload (its local uri as url); no type, no badge */
  file: Pick<CourseFile, "title" | "url"> & { type?: CourseFileType };
  /** shows the url as a photo; by default, a url ending in a photo extension */
  isImage?: boolean;
  onPress?: () => void;
  /** the file is downloading for its preview: a spinner covers it, and taps wait */
  isLoading?: boolean;
  /** over the preview's corner, e.g. send to chat and delete for the student's own file */
  actions?: ReactNode;
  /** the actions sit in the top corner instead of the bottom, e.g. a picked file's remove */
  isActionsOnTop?: boolean;
} & UnistylesVariants<typeof styles>;

// one file in the course's two-column grid: a photo shows itself, a PDF its label, with the type on top
export function CourseFileTile({
  file,
  isImage = file.url !== null && STUDY_IMAGE_URL.test(file.url),
  onPress,
  isLoading,
  actions,
  isActionsOnTop,
  layout = "grid",
}: CourseFileTileProps) {
  styles.useVariants({ layout });
  const { t } = useTranslation();
  const label = file.type
    ? `${file.title}, ${t(FILE_TYPES[file.type])}`
    : file.title;

  return (
    <View style={styles.tile}>
      <View style={styles.previewBox}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ busy: isLoading }}
          disabled={isLoading || !onPress}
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
          {file.type ? (
            <View style={styles.type}>
              <UIText size="xs" weight="semibold">
                {t(FILE_TYPES[file.type])}
              </UIText>
            </View>
          ) : null}
          {isLoading ? <UISpinner cover /> : null}
        </UIPressable>
        {actions ? (
          <View style={styles.actions(isActionsOnTop)}>{actions}</View>
        ) : null}
      </View>
      <UIText size="sm" weight="semibold" numberOfLines={2}>
        {file.title}
      </UIText>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  tile: {
    gap: theme.vs(8),
    variants: {
      layout: {
        // half the row, less half the gap between the columns
        grid: { width: "48%" },
        // a picked file in a row that scrolls sideways
        row: { width: theme.vs(150) },
      },
    },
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
  // over the preview's bottom right corner, or its top right one
  actions: (isOnTop = false) => ({
    position: "absolute" as const,
    right: theme.s(4),
    ...(isOnTop ? { top: theme.vs(4) } : { bottom: theme.vs(4) }),
    flexDirection: "row" as const,
    gap: theme.s(4),
  }),
}));
