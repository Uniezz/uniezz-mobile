import {
  type MenuAction,
  MenuView,
  type NativeActionEvent,
} from "@react-native-menu/menu";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { memo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiChatMessage, ChatReactionEmoji } from "@/@types";
import { Icon, UIAvatar, UIPressable, UIText } from "@/ui";
import {
  MESSAGE_HIGHLIGHT_IN,
  MESSAGE_READ_TRANSITION,
  MESSAGE_HIGHLIGHT_OUT,
  MESSAGE_REPLY_SWIPE,
  CHAT_REACTION_EMOJIS,
  CHAT_QUICK_REACTION,
  CHAT_REACTION_ROWS,
  MESSAGE_BUMP_SCALE,
  MESSAGE_BUMP_TRANSITION,
  apiErrorKey,
  canEditChatMessage,
  canForwardChatMessage,
  chatDay,
  chatMessageText,
  chatMessageTime,
  chatStudentName,
  isPendingChatMessage,
  myChatReaction,
  shownChatCard,
  shownChatReactions,
  splitChatText,
} from "@/utils";
import {
  useCancelChatEvent,
  useCloseChatPoll,
  useReactToChatMessage,
} from "@/hooks";
import { useIsChatSendFailed } from "@/store";
import { LocationCard } from "./LocationCard";
import { EventCard } from "./EventCard";
import { LinkPreviewCard } from "./LinkPreviewCard";
import { MessageLink } from "./MessageLink";
import { PollCard } from "./PollCard";
import { SharedCardBubble } from "./SharedCardBubble";
import { MessagePhotos } from "./MessagePhotos";
import { MessageReaction } from "./MessageReaction";
import { MessageReplyQuote } from "./MessageReplyQuote";

type MessageProps = {
  message: ApiChatMessage;
  /** the first message of its day: it gets the date line. Flags, not the neighbours themselves, so a
   * change to a neighbour does not redraw this message */
  isNewDay: boolean;
  /** the last of its sender's run: in a group, someone else's names the sender under it */
  isRunEnd: boolean;
  /** sent by the signed-in student, on the right */
  isMine: boolean;
  /** a group chat names who wrote each run of messages from someone else */
  isGroup: boolean;
  /** the student's newest own message, which keeps a line for "Read" under it */
  isLastOwn?: boolean;
  /** the other student has read this one, shown under it as "Read" */
  isReadByPeer?: boolean;
  /** names for the ids system messages carry, e.g. the group's members */
  names?: ReadonlyMap<string, string>;
  /** the context menu's Delete, on the student's own message */
  onDelete: (message: ApiChatMessage) => void;
  /** the context menu's Report, on someone else's message */
  onReport: (message: ApiChatMessage) => void;
  /** one of its photos failed to load, e.g. because its link expired */
  onPhotoError: (message: ApiChatMessage) => void;
  /** the search match just scrolled to: the bubble lights up, then fades back */
  isHighlighted?: boolean;
  /** the highlight is up; the caller drops `isHighlighted`, and it fades back */
  onHighlightEnd?: () => void;
  /** its Delete is on the way: dimmed like a pending one, with no menu */
  isDeleting?: boolean;
  /** the message this one answers, when it is loaded */
  repliedMessage?: ApiChatMessage;
  /** a swipe to the left or the menu's Reply */
  onReply: (message: ApiChatMessage) => void;
  /** a tap on the quote of the answered message */
  onReplyQuotePress: (replied: ApiChatMessage) => void;
  /** the menu's Reactions: who reacted, on All */
  onReactionsPress: (
    message: ApiChatMessage,
    emoji?: ChatReactionEmoji,
  ) => void;
  /** the menu's Edit, on the student's own text message */
  onEdit: (message: ApiChatMessage) => void;
  /** the menu's Forward */
  onForward: (message: ApiChatMessage) => void;
  /** a tap on "Not sent" under a message with photos that failed */
  onFailedSendPress: (message: ApiChatMessage) => void;
};

// one message in a thread: a bubble with its album, text and time, or a centred system line.
// A long press opens the native menu, as the profile's ⋯ menu does; from 2.3 the library lifts the
// whole bubble as the menu's preview, where iOS 26 drew a glass lens over tall ones
// memo: a FlashList renders every visible row again on each cache change, e.g. each reaction; only the
// message whose props changed redraws
export const Message = memo(function Message({
  message,
  isNewDay,
  isRunEnd,
  isMine,
  isGroup,
  isLastOwn = false,
  isReadByPeer = false,
  names,
  onDelete,
  onReport,
  onPhotoError,
  isHighlighted = false,
  onHighlightEnd,
  isDeleting = false,
  repliedMessage,
  onReply,
  onReplyQuotePress,
  onForward,
  onEdit,
  onReactionsPress,
  onFailedSendPress,
}: MessageProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const createdAt = Date.parse(message.createdAt);
  const hasPhotos = (message.attachments?.length ?? 0) > 0;
  const text = chatMessageText(message, t, names);
  const sentAt = chatMessageTime(message.createdAt, locale);
  const time =
    message.editedAt && !message.deletedAt
      ? t("chat.editedAt", { time: sentAt })
      : sentAt;
  const poll = message.deletedAt ? undefined : message.poll;
  const { closePoll, isPending: isClosingPoll } = useCloseChatPoll(
    message.conversationId,
  );
  const event = message.deletedAt ? undefined : message.event;
  const { cancelEvent, isPending: isCancellingEvent } = useCancelChatEvent(
    message.conversationId,
  );
  const { react } = useReactToChatMessage(message.conversationId, message.id);
  const myEmoji = myChatReaction(message);
  const reactions = message.deletedAt ? [] : shownChatReactions(message);
  const isFailed = useIsChatSendFailed(message.id);
  const handleFailedPress = () => onFailedSendPress(message);
  // shown before the API stored it, or while a delete, close or cancel is on the way: dimmed, and no menu
  const isPending =
    isPendingChatMessage(message) ||
    isDeleting ||
    isClosingPoll ||
    isCancellingEvent;
  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const location = message.deletedAt ? undefined : message.location;
  const card = shownChatCard(message);
  // a poll, event, location or card carries its text in the body too, for clients that cannot draw
  // it; the card is drawn instead, so the body would repeat it
  const hasContent = Boolean(poll || event || location || card);
  const hasText = !hasContent && Boolean(message.deletedAt || message.body);
  // in a group, the last of someone else's run (before another sender, a system line or a new day)
  // carries the sender's avatar and name under it
  const isSenderShown = isGroup && !isMine && isRunEnd;

  // a deleted account has no id, and no profile to open
  const handleSenderPress = () =>
    message.sender.id &&
    router.push({
      pathname: "/student/[id]",
      params: { id: message.sender.id },
    });
  const handleCopy = () =>
    Clipboard.setStringAsync(message.body ?? "").then(() =>
      toast.success(t("chat.copied")),
    );
  // the emojis on top: three compact rows of 4 on iOS, a submenu on Android, which has no row; the
  // viewer's own is checked
  const reactionAction = (emoji: string): MenuAction => ({
    id: `react:${emoji}`,
    title: emoji,
    state: emoji === myEmoji ? "on" : "off",
  });
  const reactionActions: MenuAction[] =
    Platform.OS === "ios"
      ? CHAT_REACTION_ROWS.map((row, index) => ({
          id: `reactions:${index}`,
          title: "",
          displayInline: true,
          preferredElementSize: "small",
          subactions: row.map(reactionAction),
        }))
      : [
          {
            id: "reactions",
            title: t("chat.react"),
            subactions: CHAT_REACTION_EMOJIS.map(reactionAction),
          },
        ];
  // then Reply and Forward, as in Telegram; Copy for text; Delete on your own message, Report on
  // someone else's
  const menuActions: MenuAction[] = [
    ...reactionActions,
    { id: "reply", title: t("chat.reply") },
    ...(canForwardChatMessage(message)
      ? [{ id: "forward", title: t("chat.forward") }]
      : []),
    ...(hasText && message.body ? [{ id: "copy", title: t("chat.copy") }] : []),
    ...(isMine && canEditChatMessage(message)
      ? [{ id: "edit", title: t("chat.edit") }]
      : []),
    // the creator closes their poll; votes stop from then on
    ...(poll && isMine && !poll.closed
      ? [{ id: "closePoll", title: t("chat.closePoll") }]
      : []),
    // and their event, until it is canceled or over
    ...(event && isMine && !event.canceledAt && !event.ended
      ? [{ id: "cancelEvent", title: t("chat.cancelEvent") }]
      : []),
    // who reacted: from the menu, as the chips sit inside it and a long press on one opened both
    ...(reactions.length > 0
      ? [{ id: "whoReacted", title: t("chat.reactions") }]
      : []),
    isMine
      ? {
          id: "delete",
          title: t("chat.delete"),
          attributes: { destructive: true },
        }
      : {
          id: "report",
          title: t("chat.report"),
          attributes: { destructive: true },
        },
  ];
  // choosing the emoji the viewer already reacted with takes it back
  // your own reaction gives the bubble a short bump, which settles back on its own
  const [isBumped, setIsBumped] = useState(false);
  const bumpReact = (emoji: ChatReactionEmoji | null) => {
    setIsBumped(true);
    react(emoji);
  };
  const handleBumpEnd = () => setIsBumped(false);
  // brought into view only when it is loaded
  const handleReplyQuotePress = () => {
    if (repliedMessage) onReplyQuotePress(repliedMessage);
  };
  // a double tap takes back your reaction, whichever it is, or reacts with the quick one
  const handleDoubleTap = () => bumpReact(myEmoji ? null : CHAT_QUICK_REACTION);
  // a tap on a chip belongs to the chip: there the bubble's double tap waits for this one to fail,
  // which it does not, and the chip's own press still runs; off while there are no chips
  const chipTap = Gesture.Tap()
    .enabled(reactions.length > 0)
    .cancelsTouchesInView(false);
  // the list keeps the keyboard up only for a tap something claims; the double tap is a native gesture,
  // so the bubble claims the touch itself, or the first tap closed the keyboard and moved the thread
  // away from the second. Links, chips and quotes inside still get theirs first
  const handleClaimTouch = () => hasMenu;
  // a poll's options are its own, as the chips are: a double tap there votes, it does not react
  const pollOptionsTap = Gesture.Tap()
    .enabled(Boolean(poll))
    .cancelsTouchesInView(false);
  // off on events, locations and cards, whose buttons and links cover the bubble
  const doubleTap = Gesture.Tap()
    .enabled(!(event || location || card))
    .numberOfTaps(2)
    .requireExternalGestureToFail(chipTap, pollOptionsTap)
    .runOnJS(true)
    .onEnd(handleDoubleTap);
  // on iOS a reaction picked in the menu waits for it to close (onCloseMenu fires once the dismiss
  // animation ends, patches/@react-native-menu): set under that animation, the bubble jumped as the
  // menu's snapshot of it gave way to the resized one. Android's menu has no snapshot
  // undefined: nothing picked; null: your reaction taken back
  const [pendingReaction, setPendingReaction] = useState<
    ChatReactionEmoji | null | undefined
  >(undefined);
  const handleReact = (emoji: ChatReactionEmoji) => {
    const next = emoji === myEmoji ? null : emoji;
    if (Platform.OS === "ios") setPendingReaction(next);
    else bumpReact(next);
  };
  const handleMenuClose = () => {
    if (pendingReaction === undefined) return;
    bumpReact(pendingReaction);
    setPendingReaction(undefined);
  };
  const handleMenuAction = ({ nativeEvent }: NativeActionEvent) => {
    const emoji = CHAT_REACTION_EMOJIS.find(
      (item) => nativeEvent.event === `react:${item}`,
    );
    if (emoji) return handleReact(emoji);
    if (nativeEvent.event === "reply") return onReply(message);
    if (nativeEvent.event === "forward") return onForward(message);
    if (nativeEvent.event === "copy") return handleCopy();
    if (nativeEvent.event === "edit") return onEdit(message);
    if (nativeEvent.event === "whoReacted") return onReactionsPress(message);
    if (nativeEvent.event === "closePoll")
      return closePoll(message.id).catch(showError);
    if (nativeEvent.event === "cancelEvent")
      return cancelEvent(message.id).catch(showError);
    if (nativeEvent.event === "delete") return onDelete(message);
    if (nativeEvent.event === "report") return onReport(message);
  };
  const handlePhotoError = () => onPhotoError(message);
  const handleHighlightEnd = () => {
    if (isHighlighted) onHighlightEnd?.();
  };
  // pending and deleted messages have nothing to act on
  const hasMenu = !isPending && !message.deletedAt;
  // a swipe to the left past the threshold answers the message and springs back, as in Telegram
  const swipeRef = useRef<SwipeableMethods>(null);
  const handleSwipeOpen = () => {
    swipeRef.current?.close();
    onReply(message);
  };
  const renderReplyAction = () => (
    <View style={styles.replyAction}>
      <Icon
        name="reply"
        size={18}
        uniProps={(theme) => ({ color: theme.colors.white60 })}
      />
    </View>
  );

  // inside the bubble, as in Telegram: the chips wrap across the whole bubble and the time ends their
  // last line
  const reactionChips =
    reactions.length > 0 && !isPending
      ? reactions.map((reaction) => (
          <MessageReaction
            key={reaction.emoji}
            reaction={reaction}
            isOnMine={isMine}
            onPress={bumpReact}
          />
        ))
      : null;
  // always wrapped, the chips' gesture off without chips: wrapping only with chips remounted the line
  // and its gesture on each reaction, which taxed JS on quick repeated double taps
  const footer = (
    <GestureDetector gesture={chipTap}>
      <View style={styles.footer(Boolean(reactionChips))}>
        {reactionChips}
        <UIText size="xs" style={styles.time(isMine, Boolean(reactionChips))}>
          {time}
        </UIText>
      </View>
    </GestureDetector>
  );

  const textContent = (
    <>
      <UIText color={message.deletedAt ? "secondary" : "white"}>
        {message.body && !message.deletedAt
          ? splitChatText(message.body).map((part, index) =>
              part.kind === "link" ? (
                <MessageLink key={index} link={part.value} isMine={isMine} />
              ) : (
                part.value
              ),
            )
          : text}
      </UIText>
      {message.linkPreview && !message.deletedAt ? (
        <LinkPreviewCard preview={message.linkPreview} isMine={isMine} />
      ) : null}
      {footer}
    </>
  );

  const bubble = (
    <EaseView
      animate={{ scale: isBumped ? MESSAGE_BUMP_SCALE : 1 }}
      transition={MESSAGE_BUMP_TRANSITION}
      onTransitionEnd={handleBumpEnd}
      onStartShouldSetResponder={handleClaimTouch}
      style={styles.bubble(
        isMine,
        hasPhotos,
        isPending,
        hasContent || Boolean(message.linkPreview && !message.deletedAt),
      )}
    >
      {/* a lighter layer under the content; from hidden on mount too, so a match whose cell appears
          with the scroll still lights up */}
      <EaseView
        pointerEvents="none"
        initialAnimate={{ opacity: 0 }}
        animate={{ opacity: isHighlighted ? 1 : 0 }}
        transition={
          isHighlighted ? MESSAGE_HIGHLIGHT_IN : MESSAGE_HIGHLIGHT_OUT
        }
        onTransitionEnd={handleHighlightEnd}
        style={styles.highlight}
      />
      {message.forward && !message.deletedAt ? (
        <UIText
          size="xs"
          color="soft"
          numberOfLines={1}
          style={styles.forwarded(hasPhotos)}
        >
          {message.forward.sender
            ? t("chat.forwardedFrom", {
                name: chatStudentName(message.forward.sender, t),
              })
            : t("chat.forwarded")}
        </UIText>
      ) : null}
      {message.replyTo && !message.deletedAt ? (
        <View style={styles.quote(hasPhotos)}>
          <MessageReplyQuote
            preview={message.replyTo}
            replied={repliedMessage}
            isMine={isMine}
            names={names}
            onPress={handleReplyQuotePress}
          />
        </View>
      ) : null}
      {poll ? (
        <View style={styles.cardContent}>
          <PollCard
            message={message}
            poll={poll}
            isMine={isMine}
            optionsGesture={pollOptionsTap}
          />
          {footer}
        </View>
      ) : null}
      {location ? (
        <View style={styles.cardContent}>
          <LocationCard location={location} />
          {footer}
        </View>
      ) : null}
      {event ? (
        <View style={styles.cardContent}>
          <EventCard message={message} event={event} />
          {footer}
        </View>
      ) : null}
      {card ? (
        <View style={styles.cardContent}>
          <SharedCardBubble card={card} />
          {footer}
        </View>
      ) : null}
      {hasPhotos ? (
        <View>
          <MessagePhotos
            attachments={message.attachments ?? []}
            onError={handlePhotoError}
            isUploading={isPending && !isFailed}
          />
          {/* a photo without text carries its time over the album, as in Telegram */}
          {hasText ? null : (
            <View style={styles.timeOverPhoto}>
              <UIText size="xs" color="white">
                {time}
              </UIText>
            </View>
          )}
          {hasText || !reactionChips ? null : (
            <GestureDetector gesture={chipTap}>
              <View style={styles.photoReactions}>{reactionChips}</View>
            </GestureDetector>
          )}
        </View>
      ) : null}
      {hasText ? (
        <View style={styles.text(hasPhotos)}>{textContent}</View>
      ) : null}
    </EaseView>
  );

  return (
    <View style={styles.item}>
      {isNewDay ? (
        <UIText size="xs" weight="medium" color="secondary" style={styles.day}>
          {chatDay(createdAt, locale, t("feed.today"))}
        </UIText>
      ) : null}
      {message.kind === "system" ? (
        <UIText size="xs" color="secondary" style={styles.system}>
          {text}
        </UIText>
      ) : (
        <>
          {hasMenu ? (
            <ReanimatedSwipeable
              ref={swipeRef}
              // right to left for every message, as in Telegram
              renderRightActions={renderReplyAction}
              rightThreshold={MESSAGE_REPLY_SWIPE}
              friction={2}
              overshootRight={false}
              onSwipeableWillOpen={handleSwipeOpen}
            >
              <MenuView
                shouldOpenOnLongPress
                // Reply stays first even when the menu opens upward near the composer
                preferredMenuElementOrder="fixed"
                actions={menuActions}
                onPressAction={handleMenuAction}
                onCloseMenu={handleMenuClose}
                style={styles.menu(isMine)}
              >
                <GestureDetector gesture={doubleTap}>{bubble}</GestureDetector>
              </MenuView>
            </ReanimatedSwipeable>
          ) : (
            bubble
          )}
          {isSenderShown ? (
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={chatStudentName(message.sender, t)}
              disabled={!message.sender.id}
              onPress={handleSenderPress}
              style={styles.sender}
            >
              <UIAvatar size="xs" imageSrc={message.sender.avatarUrl} />
              <UIText size="xs" weight="semibold" color="secondary">
                {chatStudentName(message.sender, t)}
              </UIText>
            </UIPressable>
          ) : null}
        </>
      )}
      {isFailed ? (
        <UIPressable
          accessibilityRole="button"
          onPress={handleFailedPress}
          hitSlop={8}
          style={styles.failed}
        >
          <UIText size="xs" weight="semibold" color="error">
            {t("chat.sendFailed")}
          </UIText>
        </UIPressable>
      ) : null}
      {/* the line is there before it is read, so "Read" fades in without moving the thread */}
      {isLastOwn ? (
        <EaseView
          initialAnimate={{ opacity: isReadByPeer ? 1 : 0 }}
          animate={{ opacity: isReadByPeer ? 1 : 0 }}
          transition={MESSAGE_READ_TRANSITION}
          accessibilityElementsHidden={!isReadByPeer}
          importantForAccessibility={
            isReadByPeer ? "auto" : "no-hide-descendants"
          }
          style={styles.read}
        >
          <UIText size="xs" color="secondary">
            {t("chat.read")}
          </UIText>
        </EaseView>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create((theme) => ({
  failed: {
    alignSelf: "flex-end",
    paddingTop: theme.vs(4),
  },
  replyAction: {
    justifyContent: "center",
    paddingHorizontal: theme.s(16),
  },
  // a bubble with photos frames them thinly, so its labels keep the text's insets
  forwarded: (hasPhotos: boolean) => ({
    paddingHorizontal: hasPhotos ? theme.s(9) : theme.s(12),
    paddingTop: hasPhotos ? theme.vs(4) : theme.vs(8),
  }),
  quote: (hasPhotos: boolean) => ({
    paddingHorizontal: hasPhotos ? theme.s(3) : theme.s(8),
    paddingTop: hasPhotos ? 0 : theme.vs(8),
  }),
  item: {
    paddingBottom: theme.vs(6),
  },
  day: {
    alignSelf: "center",
    paddingBottom: theme.vs(8),
  },
  system: {
    alignSelf: "center",
    textAlign: "center",
    paddingHorizontal: theme.s(24),
  },
  // under the last message of a run: the avatar, then the name beside it
  // only the avatar and the name are tappable, not the row's empty width
  sender: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
    marginTop: theme.vs(4),
  },
  // the bottom line of a bubble, as in Telegram: the reactions on the left, the time on the right
  footer: (hasReactions: boolean) => ({
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    gap: theme.s(4),
    // a chip is 20pt, the time line 16: margins of 2 keep a row of chips at 16, so a first reaction
    // leaves the bubble's height, and the thread above it, exactly where they were
    marginVertical: hasReactions ? -theme.vs(2) : 0,
  }),
  // under an album without text, whose time sits over the photos
  photoReactions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.s(4),
    paddingHorizontal: theme.s(8),
    paddingTop: theme.vs(6),
    paddingBottom: theme.vs(5),
  },
  // the menu wraps the bubble, so it takes the bubble's side
  menu: (mine: boolean) => ({
    alignSelf: mine ? "flex-end" : "flex-start",
  }),
  // a bubble with photos only frames them thinly; its text, if any, keeps its own padding
  bubble: (
    mine: boolean,
    hasPhotos: boolean,
    isPending: boolean,
    hasCard: boolean,
  ) => ({
    alignSelf: mine ? "flex-end" : "flex-start",
    maxWidth: hasPhotos ? undefined : theme.s(hasCard ? 260 : 220),
    padding: hasPhotos ? theme.s(3) : 0,
    borderRadius: theme.vs(16),
    borderWidth: mine ? 0 : 1,
    borderColor: theme.colors.white10,
    backgroundColor: mine ? theme.colors.blue : theme.colors.surface,
    opacity: isPending ? 0.6 : 1,
  }),
  // the same insets as a text bubble, the time under the card
  cardContent: {
    paddingTop: theme.vs(10),
    paddingBottom: theme.vs(8),
    paddingHorizontal: theme.s(14),
    gap: theme.vs(4),
  },
  // over the whole bubble, its corners included
  highlight: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.violetDark,
  },
  // under an album the text is as wide as the album and wraps there
  text: (underPhotos: boolean) => ({
    maxWidth: underPhotos ? theme.s(252) : undefined,
    paddingTop: theme.vs(underPhotos ? 6 : 10),
    paddingBottom: theme.vs(8),
    paddingHorizontal: theme.s(underPhotos ? 11 : 14),
    gap: theme.vs(2),
  }),
  // pushed to the end of the line; lifted back over the footer's negative margin beside chips
  time: (mine: boolean, hasReactions = false) => ({
    alignSelf: "flex-end",
    // a set line, so the footer is the same 16pt with chips and without
    lineHeight: theme.vs(16),
    marginLeft: "auto",
    paddingLeft: theme.s(4),
    marginBottom: hasReactions ? theme.vs(2) : 0,
    color: mine ? theme.colors.white60 : theme.colors.white40,
  }),
  timeOverPhoto: {
    position: "absolute",
    right: theme.s(8),
    bottom: theme.vs(8),
    paddingHorizontal: theme.s(6),
    paddingVertical: theme.vs(2),
    borderRadius: theme.vs(10),
    backgroundColor: theme.colors.ink40,
  },
  read: {
    alignSelf: "flex-end",
    paddingTop: theme.vs(2),
  },
}));
