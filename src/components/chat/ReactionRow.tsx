import { useBottomSheetModal } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatReaction } from "@/@types";
import { useMyProfile } from "@/hooks";
import { UIAvatar, UIPressable, UIText, UIUniversityLogo } from "@/ui";
import { chatStudentName, profileHref } from "@/utils";

type ReactionRowProps = {
  reaction: ApiChatReaction;
};

// one student who reacted, laid out like a chat in the chat list: avatar, name, university and their
// emoji, in the reactions sheet; a tap opens their profile
export const ReactionRow = ({ reaction }: ReactionRowProps) => {
  const { t } = useTranslation();
  const { data: me } = useMyProfile();
  const { dismiss } = useBottomSheetModal();
  const { student, emoji } = reaction;
  const name = chatStudentName(student, t);
  // the sheet closes as the profile opens; a deleted account has no id, and no profile to open
  const handlePress = () => {
    if (!student.id) return;
    dismiss();
    router.push(profileHref(student.id, me?.id));
  };

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${name} ${emoji}`}
      disabled={!student.id}
      onPress={handlePress}
      style={styles.row}
    >
      <UIAvatar size="lg" imageSrc={student.avatarUrl} />
      <View style={styles.text}>
        <UIText size="rg" weight="semibold" numberOfLines={1}>
          {name}
        </UIText>
        {student.universityId ? (
          <View style={styles.university}>
            <UIUniversityLogo id={student.universityId} size="xxs" />
            <UIText
              size="sm"
              color="secondary"
              numberOfLines={1}
              style={styles.universityCode}
            >
              {student.universityId.toUpperCase()}
            </UIText>
          </View>
        ) : null}
      </View>
      <UIText size="lg">{emoji}</UIText>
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
