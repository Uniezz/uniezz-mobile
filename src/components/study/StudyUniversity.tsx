import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIText, UIUniversityLogo } from "@/ui";
import { UNIVERSITY_SHORT_NAMES } from "@/utils";

type StudyUniversityProps = {
  universityId: string;
  /** after the code, e.g. a course's faculty or a professor's degree */
  detail?: string | null;
  numberOfLines?: number;
};

// the line above a course's or professor's name: the university's logo and short code, then the detail
export function StudyUniversity({
  universityId,
  detail,
  numberOfLines = 1,
}: StudyUniversityProps) {
  return (
    <View style={styles.row}>
      <UIUniversityLogo id={universityId} size="xxs" />
      <UIText
        size="xs"
        color="secondary"
        numberOfLines={numberOfLines}
        style={styles.text}
      >
        <UIText size="xs" weight="semibold" color="soft">
          {UNIVERSITY_SHORT_NAMES[universityId] ?? universityId.toUpperCase()}
        </UIText>
        {detail ? ` · ${detail}` : null}
      </UIText>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: { flexDirection: "row", alignItems: "center", gap: theme.s(6) },
  text: { flexShrink: 1 },
}));
