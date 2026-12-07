import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIText, UIUniversityLogo } from "@/ui";
import { UNIVERSITY_SHORT_NAMES } from "@/utils";

type StudyUniversityProps = {
  universityId: string;
};

// leads a course or professor card: the university's logo with its short code under it
export function StudyUniversity({ universityId }: StudyUniversityProps) {
  return (
    <View style={styles.university}>
      <UIUniversityLogo id={universityId} size="sm" />
      <UIText size="xxs" weight="semibold" color="secondary" numberOfLines={1}>
        {UNIVERSITY_SHORT_NAMES[universityId] ?? universityId.toUpperCase()}
      </UIText>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // beside the first line of a two-line name, not its middle
  university: {
    alignSelf: "flex-start",
    alignItems: "center",
    gap: theme.vs(4),
    width: theme.s(40),
  },
}));
