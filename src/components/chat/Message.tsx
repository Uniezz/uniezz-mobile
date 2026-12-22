import {
  type MenuAction,
  type MenuComponentRef,
  MenuView,
  type NativeActionEvent,
} from "@react-native-menu/menu";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { memo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { EaseView } from "react-native-ease";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiChatMessage, ChatReactionEmoji } from "@/@types";
import {
  Icon,
  UIAvatar,
  UILinkText,
  UIPressable,
  UIStaffName,
  UIText,
} from "@/ui";
import {
  MESSAGE_HIGHLIGHT_IN,
  MESSAGE_HIGHLIGHT_OUT,
  CHAT_REACTION_EMOJIS,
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
  staffAccessibilityName,
  isPendingChatMessage,
  myChatReaction,
  shownChatCard,
  chatBubbleColor,
  isChatImage,
  isEmojiMessage,
  shownChatReactions,
  CHAT_BUBBLE_WIDTH,
} from "@/utils";
import { useCancelChatEvent, useCloseChatPoll } from "@/hooks";
import { LocationCard } from "./LocationCard";
import { EventCard } from "./EventCard";
import { LinkPreviewCard } from "./LinkPreviewCard";
import { PollCard } from "./PollCard";
import { SharedCardBubble } from "./SharedCardBubble";
import { MessageFiles } from "./MessageFiles";
import { MessagePhotos } from "./MessagePhotos";
import { MessageReaction } from "./MessageReaction";
import { MessageReplyQuote } from "./MessageReplyQuote";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";

type MessageProps = {
  message: ApiChatMessage;
  /** the first message of its day: it gets the date line. Flags, not the neighbours themselves, so a
   * change to a neighbour does not redraw this message */
  isNewDay: boolean;
  /** the first of its sender's run: in a group, someone else's names the sender above it, so the eye
   * never gives the name to the next message */
  isRunStart: boolean;
  /** sent by the signed-in student, on the right */
  isMine: boolean;
  /** the colour the chat bought for the messages on the right */
  colorHue?: number | null;
  /** a group chat names who wrote each run of messages from someone else */
  isGroup: boolean;
  /** the other student has read this one: two ticks beside the time instead of one */
  isRead?: boolean;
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
  onReplyQuotePress: (messageId: string) => void;
  /** the menu's Reactions: who reacted, on All */
  onReactionsPress: (
    message: ApiChatMessage,
    emoji?: ChatReactionEmoji,
  ) => void;
  /** the menu's Edit, on the student's own text message */
  onEdit: (message: ApiChatMessage) => void;
  /** a tap on a public poll's voter count: the sheet of who chose what */
  onPollVotersPress: (message: ApiChatMessage) => void;
  /** the menu's Forward */
  onForward: (message: ApiChatMessage) => void;
  /** a chip or the menu's emojis; null takes the viewer's reaction back */
  onReact: (message: ApiChatMessage, emoji: ChatReactionEmoji | null) => void;
  /** just reacted to: the bubble gives a short bump, then the caller drops it */
  isBumped?: boolean;
  onBumpEnd?: () => void;
  /** a touch started on the row: the list's swipe and double tap act on this message (ChatThread) */
  onTouch: (message: ApiChatMessage) => void;
  /** the message the list's reply swipe holds, and how far it is swiped (ChatThread) */
  swipeId: SharedValue<string | undefined>;
  swipeX: SharedValue<number>;
};

// one message in a thread: a bubble with its album, text and time, or a centred system line.
// A long press opens the native menu, as the profile's ⋯ menu does; from 2.3 the library lifts the
// whole bubble as the menu's preview, where iOS 26 drew a glass lens over tall ones
// The list handles the swipe to reply and the double tap for all messages (ChatThread), as Telegram
// does, so a message mounts no gesture handlers of its own
// memo: a FlashList renders every visible row again on each cache change, e.g. each reaction; only the
// message whose props changed redraws
export const Message = memo(function Message({
  message,
  isNewDay,
  isRunStart,
  isMine,
  colorHue = null,
  isGroup,
  isRead = false,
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
  onPollVotersPress,
  onReactionsPress,
  onReact,
  isBumped = false,
  onBumpEnd,
  onTouch,
  swipeId,
  swipeX,
}: MessageProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const createdAt = Date.parse(message.createdAt);
  // photos form the album; files list under it, each opening on its own
  const attachments = message.deletedAt ? [] : (message.attachments ?? []);
  const photos = attachments.filter(isChatImage);
  const files = attachments.filter((item) => !isChatImage(item));
  const hasPhotos = photos.length > 0;
  const hasFiles = files.length > 0;
  const text = chatMessageText(message, t);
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
  const myEmoji = myChatReaction(message);
  const reactions = message.deletedAt ? [] : shownChatReactions(message);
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
  // one or two emojis alone stand large on the chat itself, without a bubble, as in Telegram
  const isEmoji =
    hasText &&
    !message.deletedAt &&
    attachments.length === 0 &&
    isEmojiMessage(message.body ?? "");
  // in a group, the last of someone else's run (before another sender, a system line or a new day)
  // carries the sender's avatar and name under it
  const isSenderShown = isGroup && !isMine && isRunStart;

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
    {
      id: isMine ? "delete" : "report",
      title: t(isMine ? "chat.delete" : "chat.report"),
      attributes: { destructive: true },
    },
  ];
  // choosing the emoji the viewer already reacted with takes it back; the bubble bumps (ChatThread)
  const bumpReact = (emoji: ChatReactionEmoji | null) =>
    onReact(message, emoji);
  const handleBumpEnd = () => {
    if (isBumped) onBumpEnd?.();
  };
  // the list keeps the keyboard up only for a tap something claims; the message's row claims the touch
  // itself, or a double tap's first tap closed the keyboard and moved the thread away from the second.
  // Links, chips and quotes inside still get theirs first
  const handleClaimTouch = () => hasMenu;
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
  // Android's menu drops its own long press at the slightest finger move, so a still finger was needed;
  // this one allows the gesture handler's 10pt. iOS's menu has its own, and there the detector, even
  // with its gesture off, swallowed every tap inside the bubble (the reply quote, photos, cards)
  const menuRef = useRef<MenuComponentRef>(null);
  const menuLongPress = Gesture.LongPress()
    .runOnJS(true)
    .onStart(() => menuRef.current?.show());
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
  // the row tells the list's swipe and double tap that a touch started on it: the capture runs on every
  // row a touch starts in, even when a link or chip inside then takes it, and it takes nothing itself
  const handleTouchCapture = () => {
    if (hasMenu) onTouch(message);
    return false;
  };
  // the list's reply swipe moves only the message it holds; the reply icon follows at its right edge
  const swipeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: swipeId.value === message.id ? swipeX.value : 0 },
    ],
  }));

  // the student's own sent message, as in Telegram: one tick once sent, two once the other student read
  // it. A group has no read position, so it shows none
  const ticks =
    isMine && !isGroup && !isPending && !message.deletedAt ? (
      <Icon
        name={isRead ? "check-check" : "check"}
        size={16}
        accessibilityLabel={t(isRead ? "chat.read" : "chat.sent")}
        uniProps={(theme) => ({ color: theme.colors.white60 })}
      />
    ) : null;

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
  const footer = (
    <View style={styles.footer(Boolean(reactionChips), isEmoji, isMine)}>
      {reactionChips ? (
        <View style={styles.footerChips(isEmoji && isMine)}>
          {reactionChips}
        </View>
      ) : null}
      <View style={styles.meta(Boolean(reactionChips), isEmoji && !isMine)}>
        <UIText size="xs" style={styles.time(isMine)}>
          {time}
        </UIText>
        {ticks}
      </View>
    </View>
  );

  const textContent = (
    <>
      {isEmoji ? (
        <UIText style={styles.emoji(isMine)}>{message.body?.trim()}</UIText>
      ) : message.body && !message.deletedAt ? (
        <UILinkText
          size="rg"
          color="white"
          linkTone={isMine ? "inverse" : "link"}
        >
          {message.body}
        </UILinkText>
      ) : (
        <UIText size="rg" color={message.deletedAt ? "secondary" : "white"}>
          {text}
        </UIText>
      )}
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
      style={styles.bubble(isMine, hasPhotos, isPending, isEmoji, colorHue)}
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
            onPress={onReplyQuotePress}
          />
        </View>
      ) : null}
      {poll ? (
        <View style={styles.cardContent}>
          <PollCard
            message={message}
            poll={poll}
            isMine={isMine}
            onVotersPress={onPollVotersPress}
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
        <View style={styles.sharedCard}>
          <SharedCardBubble card={card} />
          <View style={styles.sharedCardFooter}>{footer}</View>
        </View>
      ) : null}
      {hasPhotos ? (
        <View>
          <MessagePhotos
            attachments={photos}
            onError={handlePhotoError}
            isUploading={isPending}
          />
          {/* a photo without text carries its time over the album, as in Telegram */}
          {hasText || hasFiles ? null : (
            <View style={styles.timeOverPhoto}>
              <UIText size="xs" color="white">
                {time}
              </UIText>
              {ticks}
            </View>
          )}
          {hasText || hasFiles || !reactionChips ? null : (
            <View style={styles.photoReactions}>{reactionChips}</View>
          )}
        </View>
      ) : null}
      {hasFiles ? (
        <View>
          <MessageFiles
            messageId={message.id}
            files={files}
            isMine={isMine}
            isUploading={isPending}
          />
          {hasText ? null : <View style={styles.filesFooter}>{footer}</View>}
        </View>
      ) : null}
      {hasText ? (
        <View style={styles.text(hasPhotos || hasFiles)}>{textContent}</View>
      ) : null}
    </EaseView>
  );
  const menu = (
    <MenuView
      ref={menuRef}
      shouldOpenOnLongPress
      // Reply stays first even when the menu opens upward near the composer
      preferredMenuElementOrder="fixed"
      actions={menuActions}
      onPressAction={handleMenuAction}
      onCloseMenu={handleMenuClose}
    >
      {bubble}
    </MenuView>
  );

  return (
    <View
      onStartShouldSetResponderCapture={handleTouchCapture}
      style={styles.item}
    >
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
          {isSenderShown ? (
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={staffAccessibilityName(
                chatStudentName(message.sender, t),
                message.sender,
                t,
              )}
              disabled={!message.sender.id}
              onPress={handleSenderPress}
              style={styles.sender}
            >
              <UIAvatar
                size="xs"
                imageSrc={message.sender.avatarUrl}
                frame={message.sender.style?.frame}
              />
              <UIStaffName
                name={chatStudentName(message.sender, t)}
                staff={message.sender}
                size="xs"
                weight="semibold"
                color="secondary"
              >
                {message.sender.id ? <VerifiedTick /> : null}
              </UIStaffName>
            </UIPressable>
          ) : null}
          {hasMenu ? (
            <Animated.View
              onStartShouldSetResponder={handleClaimTouch}
              style={swipeStyle}
            >
              {Platform.OS === "android" ? (
                <GestureDetector gesture={menuLongPress}>
                  {menu}
                </GestureDetector>
              ) : (
                menu
              )}
              <View style={styles.replyAction}>
                <Icon
                  name="reply"
                  size={20}
                  uniProps={(theme) => ({ color: theme.colors.white60 })}
                />
              </View>
            </Animated.View>
          ) : (
            bubble
          )}
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create((theme, rt) => ({
  // past the row's right edge, slid in by the swipe
  replyAction: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: -theme.s(52),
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
    marginBottom: theme.vs(4),
  },
  // the bottom line of a bubble, as in Telegram: the reactions on the left, the time on the right.
  // The time never wraps with the chips: Android sized the bubble to fit both on one line, then
  // wrapped the time off it by a rounding error, and it vanished.
  // Under a large emoji the reactions stand above the time, both on the sender's side: no bubble holds
  // them there, so a wider reply quote would leave them floating
  footer: (hasReactions: boolean, isEmoji: boolean, mine: boolean) => ({
    flexDirection: isEmoji ? "column" : "row",
    alignItems: isEmoji && !mine ? "flex-start" : "flex-end",
    gap: theme.s(4),
    // a chip is 20pt, the time line 16: margins of 2 keep a row of chips at 16, so a first reaction
    // leaves the bubble's height, and the thread above it, exactly where they were
    marginVertical: hasReactions ? -theme.vs(2) : 0,
  }),
  // the chips wrap among themselves; the time stays beside their last line
  footerChips: (isRight: boolean) => ({
    flexShrink: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: isRight ? "flex-end" : "flex-start",
    gap: theme.s(4),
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
  // a bubble with photos only frames them thinly; its text, if any, keeps its own padding
  bubble: (
    mine: boolean,
    hasPhotos: boolean,
    isPending: boolean,
    isEmoji: boolean,
    colorHue: number | null,
  ) => ({
    alignSelf: mine ? "flex-end" : "flex-start",
    // with photos too: a one-line reply quote or forward label would otherwise stretch it to the screen
    maxWidth: rt.screen.width * CHAT_BUBBLE_WIDTH,
    padding: hasPhotos ? theme.s(3) : 0,
    borderRadius: theme.vs(16),
    backgroundColor: isEmoji
      ? "transparent"
      : colorHue !== null
        ? chatBubbleColor(colorHue)
        : mine
          ? theme.colors.purpleDeep
          : theme.colors.surface,
    opacity: isPending ? 0.6 : 1,
  }),
  // the time under files without text, at the text's insets
  filesFooter: {
    paddingTop: theme.vs(4),
    paddingBottom: theme.vs(6),
    paddingHorizontal: theme.s(11),
  },
  // the same insets as a text bubble, the time under the card
  cardContent: {
    paddingTop: theme.vs(10),
    paddingBottom: theme.vs(8),
    paddingHorizontal: theme.s(14),
    gap: theme.vs(4),
  },
  // a shared card's picture runs to the bubble's edges; its text and the time keep their insets
  sharedCard: {
    paddingBottom: theme.vs(8),
    gap: theme.vs(4),
  },
  sharedCardFooter: {
    paddingHorizontal: theme.s(14),
  },
  // over the whole bubble, its corners included
  highlight: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.violetDark,
  },
  // under an album the text is as wide as the album and wraps there
  text: (underPhotos: boolean) => ({
    // the album's width: the widest bubble less its 3pt frame on both sides
    maxWidth: underPhotos
      ? rt.screen.width * CHAT_BUBBLE_WIDTH - theme.s(6)
      : undefined,
    // Telegram's tight insets around 16pt text
    paddingTop: theme.vs(underPhotos ? 6 : 7),
    paddingBottom: theme.vs(6),
    paddingHorizontal: theme.s(11),
    gap: theme.vs(2),
  }),
  // larger than any text size; on its sender's side under a wider reply quote
  emoji: (mine: boolean) => ({
    fontSize: theme.vs(64),
    lineHeight: theme.vs(76),
    alignSelf: mine ? "flex-end" : "flex-start",
  }),
  // the time and the ticks, pushed to the end of the line; lifted back over the footer's negative
  // margin beside chips
  meta: (hasReactions: boolean, isLeft: boolean) => ({
    alignSelf: isLeft ? "flex-start" : "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(3),
    marginLeft: isLeft ? 0 : "auto",
    paddingLeft: theme.s(4),
    marginBottom: hasReactions ? theme.vs(2) : 0,
  }),
  time: (mine: boolean) => ({
    // a set line, so the footer is the same 16pt with chips and without
    lineHeight: theme.vs(16),
    color: mine ? theme.colors.white60 : theme.colors.white40,
  }),
  timeOverPhoto: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(3),
    right: theme.s(8),
    bottom: theme.vs(8),
    paddingHorizontal: theme.s(6),
    paddingVertical: theme.vs(2),
    borderRadius: theme.vs(10),
    backgroundColor: theme.colors.ink40,
  },
}));
