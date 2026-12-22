import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ProfileSummary } from "@/@types";
import { useMyProfile } from "@/hooks";
import {
  UIPressable,
  Icon,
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

// a student in the directory; opens their profile, or your own
export const StudentRow = ({ student }: { student: ProfileSummary }) => {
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
          <VerifiedTick size="md" />
        </UIStaffName>
        <View style={styles.university}>
          <UIUniversityLogo id={student.universityId} size="xxs" />
          {/* wraps instead of cutting: a 30-character @username fills the line on a small phone */}
          <UIText size="sm" color="secondary" style={styles.universityName}>
            {studentSubtitle(student)}
          </UIText>
        </View>
      </View>
      <Icon
        name="chevron-right"
        size={18}
        uniProps={(theme) => ({ color: theme.colors.white40 })}
      />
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
