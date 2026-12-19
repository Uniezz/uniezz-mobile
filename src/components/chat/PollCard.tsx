import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage } from "@/@types";
import { useVoteChatPoll } from "@/hooks";
import { Icon, UIPressable, UIRollingNumber, UIText } from "@/ui";
import {
  POLL_BAR_TRANSITION,
  POLL_SHARE_TRANSITION,
  formatCompactCount,
  isPendingChatMessage,
} from "@/utils";

type PollCardProps = {
  message: ApiChatMessage;
  poll: NonNullable<ApiChatMessage["poll"]>;
  /** on the student's own purple bubble the bars are white */
  isMine: boolean;
  /** a tap on the voter count of a public poll: who chose what */
  onVotersPress: (message: ApiChatMessage) => void;
};

// a poll in a chat: its question, how it works, and the options. A tap votes at once (one option, or
// a set when several may be picked; tapping the chosen one again takes it back). As in Telegram, the
// shares show once the viewer voted or the poll closed, so they do not sway the vote; they keep their
// place before, so voting never changes the card's size
export const PollCard = ({
  message,
  poll,
  isMine,
  onVotersPress,
}: PollCardProps) => {
  const { t } = useTranslation();
  const { mutate: vote } = useVoteChatPoll(message.conversationId, message.id);
  const myVote = poll.myVote ?? [];
  // a poll still on its way has no id the API knows, so it takes votes once stored
  const isDisabled = poll.closed || isPendingChatMessage(message);
  const isShown = myVote.length > 0 || poll.closed;
  const kind = [
    t(poll.anonymous ? "chat.pollAnonymousKind" : "chat.pollPublicKind"),
    poll.multipleChoice ? t("chat.pollMultipleKind") : null,
    poll.closed ? t("chat.pollClosed") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  // an anonymous poll never lists its voters
  const hasVoterList =
    !poll.anonymous && poll.totalVoters > 0 && !isPendingChatMessage(message);
  const handleVotersPress = () => onVotersPress(message);

  return (
    <View style={styles.poll}>
      <UIText weight="semibold">{poll.question}</UIText>
      <UIText size="xs" color="soft">
        {kind}
      </UIText>
      <View style={styles.options}>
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
              accessibilityState={{ checked: isChosen, disabled: isDisabled }}
              accessibilityLabel={`${option.text}, ${t("chat.pollVotes", { count: option.votes, formatted: String(option.votes) })}`}
              disabled={isDisabled}
              onPress={handlePress}
              style={styles.option}
            >
              <View style={styles.optionLine}>
                <View style={styles.mark(isChosen, poll.multipleChoice)}>
                  {isChosen ? <Icon name="check" size={14} /> : null}
                </View>
                <UIText size="sm" style={styles.optionText}>
                  {option.text}
                </UIText>
                {/* hidden but laid out before the vote; a new share remounts and slides up into place */}
                <EaseView
                  key={`${isShown}-${share}`}
                  initialAnimate={{ opacity: 0, translateY: isShown ? 6 : 0 }}
                  animate={{ opacity: isShown ? 1 : 0, translateY: 0 }}
                  transition={POLL_SHARE_TRANSITION}
                  accessibilityElementsHidden={!isShown}
                  importantForAccessibility={
                    isShown ? "auto" : "no-hide-descendants"
                  }
                >
                  <UIText size="sm" weight="semibold">
                    {`${share}%`}
                  </UIText>
                </EaseView>
              </View>
              <View style={styles.track}>
                {/* a full-width bar scaled from its left edge, so its growth runs on the native thread; empty
                  before the vote */}
                <EaseView
                  initialAnimate={{ scaleX: 0 }}
                  animate={{ scaleX: isShown ? share / 100 : 0 }}
                  transformOrigin={{ x: 0 }}
                  transition={POLL_BAR_TRANSITION}
                  style={styles.bar(isMine)}
                />
              </View>
            </UIPressable>
          );
        })}
      </View>
      <UIPressable
        accessibilityRole={hasVoterList ? "button" : undefined}
        disabled={!hasVoterList}
        onPress={handleVotersPress}
        style={styles.voters}
      >
        <UIRollingNumber
          size="xs"
          color="soft"
          accessibilityLabel={
            poll.totalVoters
              ? // the exact count, as the text shows it compact
                t("chat.pollVoters", {
                  count: poll.totalVoters,
                  formatted: String(poll.totalVoters),
                })
              : undefined
          }
          value={
            poll.totalVoters
              ? t("chat.pollVoters", {
                  count: poll.totalVoters,
                  formatted: formatCompactCount(poll.totalVoters),
                })
              : t("chat.pollNoVoters")
          }
        />
      </UIPressable>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // room between the options, so each one with its bar reads as its own row
  poll: {
    width: theme.s(232),
    gap: theme.vs(14),
  },
  // the options in one block for their gesture, spaced as the card's rows
  options: {
    gap: theme.vs(14),
  },
  option: {
    gap: theme.vs(6),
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
  // the count's own width, so a tap beside it still votes nothing and opens nothing
  voters: {
    alignSelf: "flex-start",
  },
  bar: (isMine: boolean) => ({
    width: "100%",
    height: "100%",
    backgroundColor: isMine ? theme.colors.white : theme.colors.purple,
  }),
}));
