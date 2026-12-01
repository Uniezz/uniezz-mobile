import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Professor } from "@/@types";
import { useRateProfessor } from "@/hooks";
import { UIGlass, UIPressable, UIText } from "@/ui";
import { UNIVERSITY_SHORT_NAMES, apiErrorKey } from "@/utils";
import { RatingInput } from "./RatingInput";

type ProfessorRowProps = {
  professor: Professor;
  /** a tap on the card, e.g. to open the professor's page; left out on that page. The stars rate in place */
  onPress?: (professor: Professor) => void;
};

export function ProfessorRow({ professor, onPress }: ProfessorRowProps) {
  const { t } = useTranslation();
  const { mutateAsync: rate, isPending, variables } = useRateProfessor();
  // the picked stars show while the rating saves, then the API's
  const myRating = (isPending ? variables.rating : professor.myRating) ?? 0;

  const handlePress = () => onPress?.(professor);
  const handleRatingChange = async (rating: number) => {
    try {
      await rate({ id: professor.id, rating });
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={professor.name}
      onPress={handlePress}
      disabled={!onPress}
      style={styles.cell}
    >
      <UIGlass radius={16} style={styles.card}>
        <View style={styles.text}>
          <UIText weight="semibold" numberOfLines={1}>
            {professor.name}
          </UIText>
          <UIText size="xs" color="secondary" numberOfLines={1}>
            {[
              professor.degree,
              UNIVERSITY_SHORT_NAMES[professor.universityId] ??
                professor.universityId,
            ]
              .filter(Boolean)
              .join(" · ")}
          </UIText>
        </View>
        <View style={styles.ratingRow}>
          <View style={styles.ratingSummary}>
            <UIText size="xs" color="secondary">
              {t("study.averageRating")}
            </UIText>
            {professor.ratingAverage > 0 ? (
              <View style={styles.average}>
                <UIText size="xs" style={styles.star}>
                  ★
                </UIText>
                <UIText size="xs" color="secondary">
                  {t("study.ratingSummary", {
                    rating: professor.ratingAverage.toFixed(1),
                    votes: professor.ratingCount,
                  })}
                </UIText>
              </View>
            ) : (
              <UIText size="xs" color="secondary">
                {t("study.noRatings")}
              </UIText>
            )}
          </View>
          <View style={styles.myRating}>
            <UIText size="xs" color="secondary">
              {t("study.yourRating")}
            </UIText>
            <RatingInput
              value={myRating}
              isClearable
              onChange={handleRatingChange}
              disabled={isPending}
              size="compact"
            />
          </View>
        </View>
      </UIGlass>
    </UIPressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  cell: { paddingBottom: theme.vs(8) },
  card: { padding: theme.s(12), gap: theme.vs(10) },
  text: { flex: 1, gap: theme.vs(3) },
  star: { color: theme.colors.amber },
  ratingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.s(8),
  },
  ratingSummary: { gap: theme.vs(2) },
  average: { flexDirection: "row", alignItems: "center", gap: theme.s(4) },
  myRating: { alignItems: "flex-end", gap: theme.vs(2) },
}));
