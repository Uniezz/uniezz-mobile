import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Professor } from "@/@types";
import { useRateProfessor } from "@/hooks";
import { UIGlass, UIPressable, UIText } from "@/ui";
import { apiErrorKey, projectRating } from "@/utils";
import { RatingInput } from "./RatingInput";
import { StudyRating } from "./StudyRating";
import { StudyUniversity } from "./StudyUniversity";

type ProfessorRowProps = {
  professor: Professor;
  /** a tap on the card opens the professor's page; left out on that page, where the card shows the stars to rate */
  onPress?: (professor: Professor) => void;
};

export function ProfessorRow({ professor, onPress }: ProfessorRowProps) {
  const { t } = useTranslation();
  const { mutateAsync: rate, isPending, variables } = useRateProfessor();
  // the picked stars show while the rating saves, then the API's
  const myRating = (isPending ? variables.rating : professor.myRating) ?? 0;
  // the average and count follow the tap too, not the API's answer a moment later
  const { ratingAverage, ratingCount } = isPending
    ? projectRating(professor, variables.rating)
    : professor;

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
        <View style={styles.header}>
          <StudyUniversity universityId={professor.universityId} />
          <View style={styles.text}>
            <UIText weight="semibold" numberOfLines={2}>
              {professor.name}
            </UIText>
            {professor.degree ? (
              <UIText size="xs" color="secondary" numberOfLines={1}>
                {professor.degree}
              </UIText>
            ) : null}
          </View>
          <StudyRating
            key={professor.id}
            rating={ratingAverage}
            ratingCount={ratingCount}
            isRatedByMe={myRating > 0}
          />
        </View>
        {/* in the list a tap opens the professor; the stars to rate are on their page */}
        {onPress ? null : (
          <View style={styles.myRating}>
            <UIText size="sm" color="secondary">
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
        )}
      </UIGlass>
    </UIPressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  cell: { paddingBottom: theme.vs(8) },
  card: { padding: theme.s(14), gap: theme.vs(12) },
  // the name starts level with the logo; a short name no longer floats beside the logo and its code
  header: { flexDirection: "row", alignItems: "flex-start", gap: theme.s(12) },
  text: { flex: 1, gap: theme.vs(3) },
  myRating: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.s(8),
  },
}));
