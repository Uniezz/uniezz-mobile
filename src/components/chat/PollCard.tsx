import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage } from "@/@types";
import { useVoteChatPoll } from "@/hooks";
import { Icon, UIPressable, UIText } from "@/ui";
import { formatCompactCount } from "@/utils";

type PollCardProps = {
  message: ApiChatMessage;
  poll: NonNullable<ApiChatMessage["poll"]>;
  /** on the student's own blue bubble the bars are white */
  isMine: boolean;
};

// a poll in a chat: its question, how it works, and the options. A tap votes at once (one option, or
// a set when several may be picked; tapping the chosen one again takes it back). The shares show once
// the viewer has voted or the poll has closed
export const PollCard = ({ message, poll, isMine }: PollCardProps) => {
  const { t, i18n } = useTranslation();
  const { mutate: vote } = useVoteChatPoll(message.conversationId, message.id);
  const myVote = poll.myVote ?? [];
  const isShown = myVote.length > 0 || poll.closed;
  const locale = i18n.resolvedLanguage ?? "en";
  const kind = [
    t(poll.anonymous ? "chat.pollAnonymousKind" : "chat.pollPublicKind"),
    poll.multipleChoice ? t("chat.pollMultipleKind") : null,
    poll.closed ? t("chat.pollClosed") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.poll}>
      <UIText weight="semibold">{poll.question}</UIText>
      <UIText size="xs" color="soft">
        {kind}
      </UIText>
      {(poll.options ?? []).map((option) => {
        const isChosen = myVote.includes(option.id);
        const share = poll.totalVoters
          ? Math.round((option.votes / poll.totalVoters) * 100)
          : 0;
        const handlePress = () =>
          vote(
            poll.multipleChoice
              ? isChosen
                ? myVote.filter((id) => id !== option.id)
                : [...myVote, option.id]
              : isChosen
                ? []
                : [option.id],
          );
        return (
          <UIPressable
            key={option.id}
            accessibilityRole={poll.multipleChoice ? "checkbox" : "radio"}
            accessibilityState={{ checked: isChosen, disabled: poll.closed }}
            accessibilityLabel={`${option.text}, ${t("chat.pollVotes", { count: option.votes })}`}
            disabled={poll.closed}
            onPress={handlePress}
            style={styles.option}
          >
            <View style={styles.optionLine}>
              <View style={styles.mark(isChosen, poll.multipleChoice)}>
                {isChosen ? <Icon name="check" size={12} /> : null}
              </View>
              <UIText size="sm" style={styles.optionText}>
                {option.text}
              </UIText>
              {isShown ? (
                <UIText size="sm" weight="semibold">
                  {`${share}%`}
                </UIText>
              ) : null}
            </View>
            {isShown ? (
              <View style={styles.track}>
                <View style={styles.bar(share, isMine)} />
              </View>
            ) : null}
          </UIPressable>
        );
      })}
      <UIText
        size="xs"
        color="soft"
        accessibilityLabel={t("chat.pollVoters", { count: poll.totalVoters })}
      >
        {t("chat.pollVoters", {
          count: poll.totalVoters,
          formatted: formatCompactCount(poll.totalVoters, locale),
        })}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  poll: {
    width: theme.s(232),
    gap: theme.vs(8),
  },
  option: {
    gap: theme.vs(4),
  },
  optionLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  // a circle for one answer, a rounded square when several may be picked
  mark: (isChosen: boolean, isMultiple: boolean) => ({
    width: theme.vs(18),
    height: theme.vs(18),
    borderRadius: isMultiple ? theme.vs(5) : theme.vs(9),
    borderWidth: 1.5,
    borderColor: isChosen ? theme.colors.white : theme.colors.white40,
    backgroundColor: isChosen ? theme.colors.white20 : undefined,
    alignItems: "center",
    justifyContent: "center",
  }),
  optionText: {
    flex: 1,
  },
  track: {
    height: theme.vs(4),
    borderRadius: theme.vs(2),
    backgroundColor: theme.colors.white10,
    overflow: "hidden",
  },
  bar: (share: number, isMine: boolean) => ({
    width: `${share}%`,
    height: "100%",
    backgroundColor: isMine ? theme.colors.white : theme.colors.blue,
  }),
}));
