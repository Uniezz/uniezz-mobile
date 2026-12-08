import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIPressable, UIGlass, UISpinner, UIText } from "@/ui";
import { StudyDifficulty } from "./StudyDifficulty";
import { StudyRating } from "./StudyRating";
import { StudyUniversity } from "./StudyUniversity";

type StudyRowProps = {
  /** the course's id: its rating animates when it changes, not when a recycled row shows another course */
  id?: string;
  title: string;
  subtitle: string;
  /** a course's university: its logo and short code start the line above the title */
  universityId?: string;
  difficulty?: number;
  /** average from 1 to 5; 0 means nobody rated yet */
  rating?: number;
  ratingCount?: number;
  /** the student's own rating; 0 when they have not rated */
  myRating?: number;
  onPress: () => void;
  /** the row is opening, e.g. a file downloading for its preview: a spinner shows, and taps wait */
  isLoading?: boolean;
  /** right side, e.g. a delete button for the student's own file */
  action?: ReactNode;
};

// one glass card per file or course, 8pt apart; a course is rated on its own page
export function StudyRow({
  id,
  title,
  subtitle,
  universityId,
  difficulty,
  rating,
  ratingCount = 0,
  myRating = 0,
  onPress,
  isLoading,
  action,
}: StudyRowProps) {
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityState={{ busy: isLoading }}
      disabled={isLoading}
      onPress={onPress}
      style={styles.cell}
    >
      <UIGlass radius={16} style={styles.row}>
        <View style={styles.text}>
          {universityId ? (
            <StudyUniversity universityId={universityId} detail={subtitle} />
          ) : (
            <UIText size="xs" color="secondary" numberOfLines={1}>
              {subtitle}
            </UIText>
          )}
          <UIText weight="semibold" numberOfLines={2}>
            {title}
          </UIText>
          {difficulty === undefined ? null : (
            <StudyDifficulty difficulty={difficulty} />
          )}
        </View>
        {isLoading ? <UISpinner /> : null}
        {action}
        {rating === undefined ? null : (
          <StudyRating
            key={id}
            rating={rating}
            ratingCount={ratingCount}
            isRatedByMe={myRating > 0}
          />
        )}
      </UIGlass>
    </UIPressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  cell: { paddingBottom: theme.vs(8) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    padding: theme.s(14),
  },
  text: { flex: 1, gap: theme.vs(3) },
}));
