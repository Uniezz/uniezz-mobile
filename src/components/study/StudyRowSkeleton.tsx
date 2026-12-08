import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIGlass, UISkeleton } from "@/ui";
import { DIFFICULTY_LEVELS } from "@/utils";

type StudyRowSkeletonProps = {
  /** stacked copies, e.g. a screenful while the list loads */
  count?: number;
  /** a course also shows its difficulty bar */
  kind?: "course" | "professor";
};

// a placeholder StudyRow or ProfessorRow: the university line (small logo, code and detail), the name
// (and a course's difficulty), the average and its count on the right
export const StudyRowSkeleton = ({
  count = 1,
  kind = "course",
}: StudyRowSkeletonProps) => (
  <View>
    {Array.from({ length: count }, (_, index) => (
      <View key={index} style={styles.cell}>
        <UIGlass radius={16} style={styles.card}>
          <View style={styles.text}>
            <View style={styles.university}>
              <UISkeleton width={16} height={16} borderRadius={4} />
              <UISkeleton width="55%" height={10} borderRadius={5} />
            </View>
            <UISkeleton width="80%" height={14} borderRadius={7} />
            {kind === "course" ? (
              <View style={styles.difficulty}>
                <UISkeleton width={52} height={10} borderRadius={5} />
                {DIFFICULTY_LEVELS.map((level) => (
                  <UISkeleton
                    key={level}
                    width={14}
                    height={5}
                    borderRadius={3}
                  />
                ))}
              </View>
            ) : null}
          </View>
          <View style={styles.rating}>
            <UISkeleton width={44} height={20} borderRadius={6} />
            <UISkeleton width={56} height={10} borderRadius={5} />
          </View>
        </UIGlass>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  // StudyRow's and ProfessorRow's spacing
  cell: { paddingBottom: theme.vs(8) },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.s(14),
    gap: theme.s(12),
  },
  // StudyUniversity: the small logo, then the code and the detail
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  text: { flex: 1, gap: theme.vs(6) },
  difficulty: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(3),
    marginTop: theme.vs(2),
  },
  // StudyRating's fixed box
  rating: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: theme.vs(4),
    width: theme.s(80),
    minHeight: theme.vs(44),
  },
}));
