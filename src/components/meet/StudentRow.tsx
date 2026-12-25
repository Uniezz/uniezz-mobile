import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Author } from "@/@types";
import { useMyProfile } from "@/hooks";
import {
  UIPressable,
  UIAvatar,
  UIStaffName,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import {
  authorName,
  profileHref,
  staffAccessibilityName,
  studentSubtitle,
} from "@/utils";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";

type StudentRowProps = {
  /** staff also see unverified students, who get no tick */
  student: Author & { verified?: boolean };
  /** before the university, e.g. "organizer" */
  note?: string;
};

// a student in the directory; opens their profile, or your own
export const StudentRow = ({ student, note }: StudentRowProps) => {
  const { t } = useTranslation();
  const name = authorName(student) || t("apiState.student");
  const { data: me } = useMyProfile();
  const handlePress = () => router.push(profileHref(student.id, me?.id));

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={staffAccessibilityName(name, student, t)}
      onPress={handlePress}
      style={styles.row}
    >
      <UIAvatar
        imageSrc={student.avatarUrl}
        frame={student.style?.frame}
        style={styles.avatar}
      />
      <View style={styles.text}>
        <UIStaffName
          name={name}
          staff={student}
          weight="semibold"
          badgeSize="md"
        >
          {student.verified === false ? null : <VerifiedTick size="md" />}
        </UIStaffName>
        <View style={styles.university}>
          <UIUniversityLogo id={student.universityId} size="xxs" />
          {/* wraps instead of cutting: a 30-character @username fills the line on a small phone */}
          <UIText size="sm" color="secondary" style={styles.universityName}>
            {[note, studentSubtitle(student)].filter(Boolean).join(" · ")}
          </UIText>
        </View>
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  avatar: { borderWidth: 0 },
  // a plain row like the chat list's, no card
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(4),
  },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  universityName: {
    flexShrink: 1,
  },
}));
