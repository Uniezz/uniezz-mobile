import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatStudent } from "@/@types";
import { useMyProfile } from "@/hooks";
import {
  UIAvatar,
  UIPressable,
  UIStudentName,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import { chatStudentName, profileHref, studentSubtitle } from "@/utils";

type ChatStudentRowProps = {
  student: ApiChatStudent;
  /** their reaction, at the row's end */
  emoji?: string;
};

// one student in a chat sheet (who reacted, who voted), laid out like a chat in the chat list: avatar,
// name, university and their emoji if any; a tap opens their profile
export const ChatStudentRow = ({ student, emoji }: ChatStudentRowProps) => {
  const { t } = useTranslation();
  const { data: me } = useMyProfile();
  const name = chatStudentName(student, t);
  // the sheet stays open under the profile, so Back returns to it; a deleted account has no id, and no
  // profile to open
  const handlePress = () => {
    if (!student.id) return;
    router.push(profileHref(student.id, me?.id));
  };

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={emoji ? `${name} ${emoji}` : name}
      disabled={!student.id}
      onPress={handlePress}
      style={styles.row}
    >
      <UIAvatar
        size="lg"
        imageSrc={student.avatarUrl}
        frame={student.style?.frame}
      />
      <View style={styles.text}>
        <View style={styles.name}>
          <UIStudentName
            name={name}
            look={student.style}
            size="rg"
            weight="semibold"
            style={styles.shrink}
          />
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
          </View>
        ) : null}
      </View>
      {emoji ? (
        <UIText size="lg" emoji>
          {emoji}
        </UIText>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the same row as ConversationRow
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(3),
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
  // Geist's caps sit below the middle of its line box, so beside the logo the text looks low
  universityCode: {
    transform: [{ translateY: -theme.vs(1) }],
  },
}));
