import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage } from "@/@types";
import { useAnswerChatEvent } from "@/hooks";
import { Icon, UIChip, UILinkText, UIText } from "@/ui";
import {
  CHAT_EVENT_ANSWERS,
  formatCompactCount,
  isPendingChatMessage,
} from "@/utils";

type EventCardProps = {
  message: ApiChatMessage;
  event: NonNullable<ApiChatMessage["event"]>;
};

// an event in a group chat: its title, when and where, how many are going, and the viewer's answer.
// A tap answers at once; tapping the chosen answer again takes it back. A canceled or ended event
// only shows its result
export const EventCard = ({ message, event }: EventCardProps) => {
  const { t, i18n } = useTranslation();
  const { mutate: answer } = useAnswerChatEvent(
    message.conversationId,
    message.id,
  );
  const locale = i18n.resolvedLanguage ?? "en";
  const isClosed = Boolean(event.canceledAt) || event.ended;
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(Date.parse(event.startsAt));

  return (
    <View style={styles.event}>
      <View style={styles.line}>
        <Icon name="calendar" size={18} />
        <UIText weight="semibold" style={styles.grow}>
          {event.title}
        </UIText>
      </View>
      <UIText size="sm" color="soft">
        {when}
      </UIText>
      {event.place ? (
        <View style={styles.line}>
          <Icon name="map-pin" size={16} />
          <UILinkText size="sm" color="soft" style={styles.grow}>
            {event.place}
          </UILinkText>
        </View>
      ) : null}
      {isClosed ? (
        <UIText size="sm" weight="semibold">
          {t(event.canceledAt ? "chat.eventCanceled" : "chat.eventEnded")}
        </UIText>
      ) : null}
      <UIText
        size="xs"
        color="soft"
        accessibilityLabel={t("chat.eventCounts", {
          going: event.going,
          maybe: event.maybe,
        })}
      >
        {t("chat.eventCounts", {
          going: formatCompactCount(event.going),
          maybe: formatCompactCount(event.maybe),
        })}
      </UIText>
      {/* an event still on its way takes answers once stored */}
      {isClosed || isPendingChatMessage(message) ? null : (
        <View style={styles.answers}>
          {CHAT_EVENT_ANSWERS.map(([value, label]) => {
            const isChosen = event.myAnswer === value;
            const handlePress = () => answer(isChosen ? null : value);
            return (
              <UIChip
                key={value}
                label={t(label)}
                selected={isChosen}
                onPress={handlePress}
              />
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  event: {
    width: theme.s(232),
    gap: theme.vs(6),
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  grow: {
    flex: 1,
  },
  answers: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.s(6),
    marginTop: theme.vs(2),
  },
}));
