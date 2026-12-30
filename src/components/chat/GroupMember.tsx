import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMember } from "@/@types";
import { useMyProfile } from "@/hooks";
import {
  Icon,
  UIAvatar,
  UIIconButton,
  UIPressable,
  UIStaffBadge,
  UIStudentName,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import {
  chatStudentName,
  profileHref,
  staffAccessibilityName,
  studentSubtitle,
} from "@/utils";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";

type GroupMemberProps = {
  member: ApiChatMember;
  /** shows a remove button, for the owner on everyone but themselves */
  canRemove: boolean;
  onRemove: (userId: string, name: string) => void;
  /** this member is being removed: the button spins */
  isRemoving?: boolean;
};

// one member of a group: avatar, name, university and the owner mark, a plain row like the chat list's;
// a tap opens their profile, or your own
export const GroupMember = ({
  member,
  canRemove,
  onRemove,
  isRemoving,
}: GroupMemberProps) => {
  const { t } = useTranslation();
  const { student } = member;
  const name = chatStudentName(student, t);
  // a deleted account has no id, and nothing to remove
  const userId = student.id;
  const handleRemovePress = () => userId && onRemove(userId, name);
  const { data: me } = useMyProfile();
  const handlePress = () => userId && router.push(profileHref(userId, me?.id));

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={staffAccessibilityName(name, student, t)}
      disabled={!userId}
      onPress={handlePress}
      style={styles.row}
    >
      <UIAvatar imageSrc={student.avatarUrl} frame={student.style?.frame} />
      <View style={styles.text}>
        <View style={styles.name}>
          <UIStudentName
            name={name}
            look={student.style}
            size="rg"
            weight="semibold"
            numberOfLines={1}
            style={styles.shrink}
          />
          <VerifiedTick size="md" />
        </View>
        {student.universityId ? (
          <View style={styles.university}>
            <UIUniversityLogo id={student.universityId} size="xxs" />
            <UIText size="sm" color="secondary" style={styles.universityCode}>
              {studentSubtitle({
                ...student,
                universityId: student.universityId,
              })}
            </UIText>
            <UIStaffBadge staff={student} size="sm" />
          </View>
        ) : null}
      </View>
      {member.role === "owner" ? (
        <UIText size="xs" weight="semibold" color="secondary">
          {t("chat.owner")}
        </UIText>
      ) : null}
      {canRemove && userId ? (
        <UIIconButton
          size="sm"
          accessibilityRole="button"
          accessibilityLabel={t("chat.removeMemberTitle", { name })}
          loading={isRemoving}
          onPress={handleRemovePress}
        >
          <Icon name="x" size={16} />
        </UIIconButton>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(2),
  },
  name: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  shrink: { flexShrink: 1 },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  // fills the line, so the staff badge sits at its right end. Geist's caps sit below the middle of its line
  // box, so beside the logo the text looks low
  universityCode: {
    flex: 1,
    transform: [{ translateY: -theme.vs(1) }],
  },
}));
