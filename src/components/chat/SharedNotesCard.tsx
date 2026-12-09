import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiSharedNotes } from "@/@types";
import { StudyUniversity } from "@/components/study";
import { UIImage, UISpinner, UIText } from "@/ui";
import { FILE_TYPES } from "@/utils";

type SharedNotesCardProps = {
  notes: ApiSharedNotes;
  itemId: string;
  title: string | null;
  imageUrl: string | null;
  /** the file downloads to open: its preview dims and waits, as a course's file tile does */
  isOpening: boolean;
};

// a notes file shared into a chat, as a course shows its files: across the top the preview of an image or "PDF" with
// the file type over it, the title, then the university and course
export const SharedNotesCard = ({
  notes,
  itemId,
  title,
  imageUrl,
  isOpening,
}: SharedNotesCardProps) => {
  const { t } = useTranslation();

  return (
    <>
      <View style={styles.preview}>
        {imageUrl ? (
          <UIImage
            // presigned: the item id keeps the cached image across fresh links
            source={{ uri: imageUrl, cacheKey: itemId }}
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
            {t(FILE_TYPES[notes.type])}
          </UIText>
        </View>
        {isOpening ? <UISpinner cover /> : null}
      </View>
      <View style={styles.body}>
        <UIText weight="semibold" numberOfLines={2}>
          {title}
        </UIText>
        <StudyUniversity
          universityId={notes.universityId}
          detail={notes.courseName}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  preview: {
    aspectRatio: 4 / 3,
    alignItems: "center",
    justifyContent: "center",
    // the same dark band as a shared course's top
    backgroundColor: theme.colors.ink40,
  },
  // at a text bubble's insets
  body: {
    paddingTop: theme.vs(2),
    paddingHorizontal: theme.s(14),
    gap: theme.vs(6),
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
}));
