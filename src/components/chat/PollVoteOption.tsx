import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage, ApiChatStudent } from "@/@types";
import { Icon, UIAvatar, UIPressable, UIText } from "@/ui";
import { formatCompactCount } from "@/utils";

type PollVoteOptionProps = {
  option: NonNullable<NonNullable<ApiChatMessage["poll"]>["options"]>[number];
  totalVoters: number;
  /** its latest voters, at most 3; empty while they load */
  voters: ApiChatStudent[];
  onPress: (optionId: number) => void;
};

// one option in the poll votes sheet: its full text, the latest voters' avatars, its count and share; a tap
// opens everyone who chose it
export const PollVoteOption = ({
  option,
  totalVoters,
  voters,
  onPress,
}: PollVoteOptionProps) => {
  const { t } = useTranslation();
  const hasVotes = option.votes > 0;
  const share = totalVoters
    ? Math.round((option.votes / totalVoters) * 100)
    : 0;
  const handlePress = () => onPress(option.id);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${option.text}, ${t("chat.pollVotes", {
        count: option.votes,
        formatted: String(option.votes),
      })}`}
      accessibilityState={{ disabled: !hasVotes }}
      disabled={!hasVotes}
      onPress={handlePress}
      style={styles.option}
    >
      <View style={styles.text}>
        <UIText weight="semibold">{option.text}</UIText>
        <View style={styles.summary}>
          {voters.length > 0 ? (
            <View style={styles.avatars}>
              {voters.map((student, index) => (
                <UIAvatar
                  key={student.id ?? index}
                  size="xs"
                  imageSrc={student.avatarUrl}
                  frame={student.style?.frame}
                  style={styles.avatar(index)}
                />
              ))}
            </View>
          ) : null}
          <UIText size="sm" color="secondary">
            {`${t("chat.pollVotes", {
              count: option.votes,
              formatted: formatCompactCount(option.votes),
            })} · ${share}%`}
          </UIText>
        </View>
      </View>
      {hasVotes ? (
        <Icon
          name="chevron-right"
          size={18}
          uniProps={(theme) => ({ color: theme.colors.white40 })}
        />
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(12),
  },
  text: {
    flex: 1,
    gap: theme.vs(8),
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  avatars: {
    flexDirection: "row",
  },
  // each avatar tucks under the one before it, ringed in the sheet's colour so the edges read
  avatar: (index: number) => ({
    marginLeft: index === 0 ? 0 : -theme.s(8),
    borderWidth: 2,
    borderColor: theme.colors.surface,
  }),
}));
