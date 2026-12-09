import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { UIText } from "@/ui";
import { DIFFICULTY_LEVELS } from "@/utils";

type StudyDifficultyProps = UnistylesVariants<typeof styles> & {
  /** from 1 to 5 */
  difficulty: number;
};

// a course's difficulty: its label and a bar of five segments
export function StudyDifficulty({ difficulty, stacked }: StudyDifficultyProps) {
  const { t } = useTranslation();
  styles.useVariants({ stacked });

  return (
    <View
      style={styles.difficulty}
      accessible
      accessibilityLabel={t("study.difficultyValue", { difficulty })}
    >
      <UIText size="xs" color="secondary">
        {t("study.difficulty")}
      </UIText>
      <View style={styles.segments}>
        {DIFFICULTY_LEVELS.map((level) => (
          <View key={level} style={styles.segment(level <= difficulty)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  difficulty: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
    marginTop: theme.vs(2),
    variants: {
      // the label above the bar, where the row is too narrow for both, e.g. a card in a chat
      stacked: {
        true: {
          flexDirection: "column",
          alignItems: "flex-start",
          gap: theme.vs(6),
          marginTop: 0,
        },
      },
    },
  },
  segments: { flexDirection: "row", gap: theme.s(3) },
  segment: (filled: boolean) => ({
    width: theme.s(14),
    height: theme.vs(5),
    borderRadius: theme.vs(3),
    backgroundColor: filled ? theme.colors.ember : theme.colors.white14,
  }),
}));
