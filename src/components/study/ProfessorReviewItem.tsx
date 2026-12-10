import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ProfessorReview } from "@/@types";
import { Icon, UIIconButton, UIText } from "@/ui";

type ProfessorReviewItemProps = {
  review: ProfessorReview;
  onReportPress: (review: ProfessorReview) => void;
};

// an anonymous review, as on the web: its text, when it was last written, and a Report flag top right
// for someone else's; your own has no actions here, the page's pinned form changes it
export const ProfessorReviewItem = ({
  review,
  onReportPress,
}: ProfessorReviewItemProps) => {
  const { t, i18n } = useTranslation();
  const updated = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(review.updatedAt));
  const handleReportPress = () => onReportPress(review);

  return (
    <View style={styles.item}>
      <View style={styles.top}>
        <UIText color="soft" style={styles.grow}>
          {review.content}
        </UIText>
        {/* yours is changed in the page's form, and is not yours to report */}
        {review.isMine ? null : (
          <UIIconButton
            size="sm"
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("chat.report")}
            onPress={handleReportPress}
          >
            <Icon
              name="flag"
              size={16}
              uniProps={(theme) => ({ color: theme.colors.red })}
            />
          </UIIconButton>
        )}
      </View>
      <UIText size="xs" color="secondary">
        {updated}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  item: {
    gap: theme.vs(6),
  },
  // the text, and the Report flag in the top right corner
  top: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.s(12),
  },
  grow: { flex: 1 },
}));
