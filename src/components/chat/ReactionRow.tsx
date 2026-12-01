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
  /** the first and last rows close the panel the rows draw together */
  isFirst: boolean;
  isLast: boolean;
};

// one student who reacted: avatar, name, university and their emoji, as a slice of one inset panel
// like a group's members, in the reactions sheet; a tap opens their profile
export const ReactionRow = ({
  reaction,
  isFirst,
  isLast,
}: ReactionRowProps) => {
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
    <View style={styles.panel(isFirst, isLast)}>
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${emoji}`}
        disabled={!student.id}
        onPress={handlePress}
        style={styles.row(isLast)}
      >
        <UIAvatar imageSrc={student.avatarUrl} />
        <View style={styles.text}>
          <UIText weight="semibold" size="rg" numberOfLines={1}>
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
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the same panel slice as GroupMember
  panel: (isFirst: boolean, isLast: boolean) => ({
    paddingHorizontal: theme.s(6),
    paddingTop: isFirst ? theme.vs(6) : 0,
    paddingBottom: isLast ? theme.vs(6) : theme.vs(2),
    backgroundColor: theme.colors.white3,
    borderColor: theme.colors.white12,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderTopWidth: isFirst ? 1 : 0,
    borderBottomWidth: isLast ? 1 : 0,
    borderTopLeftRadius: isFirst ? theme.vs(24) : 0,
    borderTopRightRadius: isFirst ? theme.vs(24) : 0,
    borderBottomLeftRadius: isLast ? theme.vs(24) : 0,
    borderBottomRightRadius: isLast ? theme.vs(24) : 0,
  }),
  row: (isLast: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(11),
    paddingHorizontal: theme.s(10),
    borderBottomWidth: 1,
    borderBottomColor: isLast ? "transparent" : theme.colors.white5,
  }),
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
