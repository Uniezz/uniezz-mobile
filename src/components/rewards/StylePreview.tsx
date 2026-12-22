import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { StudentStyle } from "@/@types";
import { useMyProfile } from "@/hooks";
import { UIAvatar, UIStudentName } from "@/ui";
import { authorName, NO_STYLE } from "@/utils";

type StylePreviewProps = {
  /** what to try on, over what the student already wears */
  look?: Partial<StudentStyle>;
};

// the student's own avatar and name as others would see them with the look on
export const StylePreview = ({ look }: StylePreviewProps) => {
  const { t } = useTranslation();
  const { data: profile } = useMyProfile();
  const style = { ...(profile?.style ?? NO_STYLE), ...look };

  return (
    <View style={styles.preview}>
      <UIAvatar size="xl" imageSrc={profile?.avatarUrl} frame={style.frame} />
      <View style={styles.name}>
        <UIStudentName
          name={(profile && authorName(profile)) || t("apiState.student")}
          look={style}
          size="lg"
          weight="bold"
          numberOfLines={1}
          style={styles.shrink}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  preview: {
    alignItems: "center",
    gap: theme.vs(20),
    paddingVertical: theme.vs(16),
  },
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  shrink: { flexShrink: 1 },
}));
