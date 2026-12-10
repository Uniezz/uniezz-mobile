import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { RatingInput } from "@/components/study";
import { Icon, UIIconButton, UIText } from "@/ui";

type DormReviewItemProps = {
  id: string;
  rating: number;
  content: string;
  /** when it was last written or published */
  date: string;
  /** leaves out Report: the student's own review, or one imported from Google Maps */
  onReportPress?: (id: string) => void;
};

// an anonymous review of a dorm: its stars, its text, the date, and Report for someone else's
export const DormReviewItem = ({
  id,
  rating,
  content,
  date,
  onReportPress,
}: DormReviewItemProps) => {
  const { t, i18n } = useTranslation();
  const written = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: "medium",
  }).format(new Date(date));
  const handleReportPress = () => onReportPress?.(id);

  return (
    <View style={styles.item}>
      <View style={styles.top}>
        <View style={styles.grow}>
          <RatingInput value={rating} size="compact" />
        </View>
        {onReportPress ? (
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
        ) : null}
      </View>
      {content ? <UIText color="soft">{content}</UIText> : null}
      <UIText size="xs" color="secondary">
        {written}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  item: {
    gap: theme.vs(6),
  },
  // the stars, and the Report flag in the top right corner
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  grow: { flex: 1 },
}));
