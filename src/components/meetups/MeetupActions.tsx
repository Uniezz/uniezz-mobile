import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Meetup } from "@/@types";
import {
  useJoinMeetup,
  useLeaveMeetup,
  useMeetup,
  useStudentGate,
} from "@/hooks";
import { Icon, UIButton, UIText } from "@/ui";
import {
  apiErrorKey,
  isMeetupOver,
  isOfflineError,
  meetupPhase,
} from "@/utils";

type MeetupActionsProps = {
  meetup: Meetup;
};

// the button at the bottom of a meetup's card: ask to join, take the request back, or open the chat, with the
// reason above it when it cannot be pressed or did not work
export const MeetupActions = ({ meetup }: MeetupActionsProps) => {
  const { t } = useTranslation();
  const studentGate = useStudentGate();
  const { refetch } = useMeetup(meetup.id);
  const { joinMeetup, isPending, error } = useJoinMeetup(meetup.id);
  const { leaveMeetup, isPending: isLeaving } = useLeaveMeetup(meetup.id);
  const isFull = meetup.participantCount >= meetup.capacity;

  const handleChatPress = () => {
    if (!meetup.conversationId) {
      // the chat is made a moment after joining; until then the card asks again
      toast(t("meetups.chatPending"));
      return refetch();
    }
    // over the open card, not over the Chat tab as openConversation does, so Back returns to the card
    router.push({
      pathname: "/chat/[id]",
      params: { id: meetup.conversationId },
    });
  };
  const handleJoinPress = () => {
    if (studentGate()) return;
    joinMeetup();
  };
  const showError = (leaveError: unknown) =>
    toast.error(t(apiErrorKey(leaveError)));
  const handleWithdrawPress = () => leaveMeetup().catch(showError);

  if (meetup.joined)
    // once the meetup is over its chat is archived in 48 hours, and the button goes with it
    return meetup.conversationId || !isMeetupOver(meetup) ? (
      <UIButton
        accessibilityRole="button"
        onPress={handleChatPress}
        style={styles.button}
      >
        <Icon
          name="message-circle"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.ink })}
        />
        <UIText size="rg" weight="semibold" color="black">
          {t("meetups.openChat")}
        </UIText>
      </UIButton>
    ) : null;
  if (meetupPhase(meetup) !== "upcoming" || meetup.requestStatus === "refused")
    return null;
  if (meetup.requestStatus === "pending")
    return (
      <View style={styles.actions}>
        <UIText size="sm" color="secondary" style={styles.centered}>
          {t("meetups.requestSent")}
        </UIText>
        <UIButton
          type="secondary"
          accessibilityRole="button"
          loading={isLeaving}
          onPress={handleWithdrawPress}
        >
          <UIText size="rg" weight="semibold">
            {t("meetups.withdraw")}
          </UIText>
        </UIButton>
      </View>
    );
  const isOffline = isOfflineError(error);
  // the first that applies
  const label =
    (isFull && "meetups.full") ||
    (isOffline && "meetups.retry") ||
    (meetup.official && "meetups.join") ||
    "meetups.ask";
  return (
    <View style={styles.actions}>
      {error ? (
        <UIText
          size="sm"
          color="error"
          accessibilityRole="alert"
          style={styles.centered}
        >
          {t(isOffline ? "meetups.sendFailed" : apiErrorKey(error))}
        </UIText>
      ) : null}
      <UIButton
        type={isFull ? "secondary" : undefined}
        accessibilityRole="button"
        disabled={isFull}
        loading={isPending}
        onPress={handleJoinPress}
      >
        <UIText size="rg" weight="semibold" color={isFull ? "white" : "black"}>
          {t(label)}
        </UIText>
      </UIButton>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // three times the map button beside it
  actions: { flex: 3, gap: theme.vs(10) },
  button: {
    flex: 3,
    flexDirection: "row",
    gap: theme.s(8),
  },
  centered: { textAlign: "center" },
}));
