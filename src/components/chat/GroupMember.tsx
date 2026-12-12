import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMember } from "@/@types";
import {
  Icon,
  UIAvatar,
  UIIconButton,
  UIStaffName,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import {
  chatStudentName,
  staffAccessibilityName,
  UNIVERSITY_SHORT_NAMES,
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

// one member of a group: avatar, name, university and the owner mark, a plain row like the chat list's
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

  return (
    <View style={styles.row}>
      <UIAvatar imageSrc={student.avatarUrl} />
      <View style={styles.text}>
        <View
          accessible
          accessibilityLabel={staffAccessibilityName(name, student.roles, t)}
        >
          <UIStaffName
            name={name}
            roles={student.roles}
            size="rg"
            weight="semibold"
          >
            <VerifiedTick size="md" />
          </UIStaffName>
        </View>
        {student.universityId ? (
          <View style={styles.university}>
            <UIUniversityLogo id={student.universityId} size="xxs" />
            <UIText
              size="sm"
              color="secondary"
              numberOfLines={1}
              style={styles.universityCode}
            >
              {UNIVERSITY_SHORT_NAMES[student.universityId] ??
                student.universityId.toUpperCase()}
            </UIText>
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
    </View>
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
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  // Geist's caps sit below the middle of its line box, so beside the logo the text looks low
  universityCode: {
    transform: [{ translateY: -theme.vs(1) }],
  },
}));
