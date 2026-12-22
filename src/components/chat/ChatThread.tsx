import { FlashList, FlashListRef } from "@shopify/flash-list";
import * as Haptics from "expo-haptics";
import { Ref, useCallback, useState } from "react";
import { Keyboard, ScrollViewProps, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { KeyboardChatScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage, ChatReactionEmoji } from "@/@types";
import { useReactToChatMessage } from "@/hooks";
import { useHapticsStore } from "@/store";
import { UISpinner } from "@/ui";
import {
  CHAT_QUICK_REACTION,
  MESSAGE_DOUBLE_TAP_DELAY,
  MESSAGE_REPLY_SWIPE,
  MESSAGE_SWIPE_START,
  canDoubleTapChatMessage,
  startsChatRun,
  myChatReaction,
  startsChatDay,
} from "@/utils";
import { Message } from "./Message";

// lifts the latest messages with the keyboard, like the post comments; inverted, as the list is.
// The list ends above the home indicator (UIPage pads it), which the keyboard already covers
const ThreadScrollView = (
  props: ScrollViewProps & { extraContentPadding?: SharedValue<number> },
) => {
  const { bottom } = useSafeAreaInsets();
  // scrolled up, the keyboard covers the bottom instead of lifting the thread, so a message replied to
  // stays in view, as in Telegram; at the end the thread rises with it
  return (
    <KeyboardChatScrollView
      {...props}
      inverted
      offset={bottom}
      keyboardLiftBehavior="whenAtEnd"
    />
  );
};

type ChatThreadProps = {
  ref?: Ref<FlashListRef<ApiChatMessage>>;
  /** newest first, as the API pages them */
  messages: ApiChatMessage[];
  /** the signed-in student, whose messages sit on the right */
  myId?: string;
  /** the composer floating over the list's bottom; the newest message stays above it */
  composerHeight: number;
  /** the composer grown past composerHeight; the list's inset and scroll follow it on the UI thread */
  composerGrowth?: SharedValue<number>;
  /** the composer's open tray: the messages move up with it, frame by frame */
  trayHeight?: SharedValue<number>;
  /** scrolled up to the oldest loaded message, e.g. to load older pages */
  onEndReached: () => void;
  /** an older page is loading: a spinner shows above the oldest message */
  isFetchingOlder: boolean;
  /** scrolled down to the newest loaded message, around a search match: newer pages load there, and
   * the list keeps what is on screen in place as they join under it */
  onStartReached?: () => void;
  /** a newer page is loading: a spinner shows under the newest message */
  isFetchingNewer?: boolean;
  /** the newest message came into view or left it */
  onLatestVisible: (visible: boolean) => void;
  /** a group chat names who wrote each run of messages from someone else */
  isGroup: boolean;
  /** the colour the chat bought for the messages on the right */
  /** the viewer's own message colour, so a message on its way shows it too */
  myColorHue?: number | null;
  /** the other student's read position in a direct chat; the latest own message it covers shows "Read" */
  peerReadSeq?: number;
  /** the message menu's Delete and Report */
  onDeleteMessage: (message: ApiChatMessage) => void;
  /** the message whose Delete is on the way */
  deletingId?: string;
  /** a swipe or the menu's Reply: the composer quotes the message */
  onReplyMessage: (message: ApiChatMessage) => void;
  /** a tap on a quote: the thread scrolls to the answered message */
  onReplyQuotePress: (messageId: string) => void;
  /** the menu's Forward: the student picks a chat to send it to */
  onForwardMessage: (message: ApiChatMessage) => void;
  /** the menu's Edit: the composer takes the message's text */
  onEditMessage: (message: ApiChatMessage) => void;
  /** a public poll's voter count: the sheet of who chose what */
  onPollVotersPress: (message: ApiChatMessage) => void;
  /** the message menu's Reactions: the sheet of who reacted */
  onReactionsPress: (
    message: ApiChatMessage,
    emoji?: ChatReactionEmoji,
  ) => void;
  onReportMessage: (message: ApiChatMessage) => void;
  /** a photo in a message failed to load */
  onPhotoError: (message: ApiChatMessage) => void;
  /** the search match just scrolled to: its bubble lights up, then fades back */
  highlightedId?: string;
  onHighlightEnd?: () => void;
  /** another field, e.g. the search overlay, owns the keyboard: the messages stay where they are */
  isKeyboardFrozen?: boolean;
};

// inverted, so the newest message sits at the bottom and the list starts there, with room for the
// composer that floats over it; messages scroll on under the composer
export function ChatThread({
  ref,
  messages,
  myId,
  composerHeight,
  composerGrowth,
  trayHeight,
  onEndReached,
  isFetchingOlder,
  onStartReached,
  isFetchingNewer = false,
  onLatestVisible,
  isGroup,
  myColorHue,
  peerReadSeq = 0,
  onDeleteMessage,
  onReportMessage,
  onPhotoError,
  isKeyboardFrozen = false,
  highlightedId,
  deletingId,
  onHighlightEnd,
  onReplyMessage,
  onReplyQuotePress,
  onForwardMessage,
  onEditMessage,
  onPollVotersPress,
  onReactionsPress,
}: ChatThreadProps) {
  // moved, not scrolled: a scroll that follows each frame of the tray falls behind and leaves the
  // newest message under the composer. The keyboard keeps its own lift through KeyboardChatScrollView
  // FlashList wraps its scroll view in React Native's Animated, which walks every prop it gets on each
  // render, a shared value's `value` included; handed over here, the shared value skips that wrapper
  const renderScrollComponent = useCallback(
    (props: ScrollViewProps) => (
      <ThreadScrollView {...props} extraContentPadding={composerGrowth} />
    ),
    [composerGrowth],
  );
  const trayStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -(trayHeight?.value ?? 0) }],
  }));
  // the message a touch started on, told by its row (Message); reset first, so a touch between rows
  // holds none
  const touchedId = useSharedValue<string | undefined>(undefined);
  const handleTouchCapture = () => {
    touchedId.value = undefined;
    return false;
  };
  const handleMessageTouch = (message: ApiChatMessage) => {
    touchedId.value = message.id;
  };
  // a swipe to the left anywhere on a message's row answers it, as in Telegram: one handler for the
  // whole list, which moves only the message it holds (Message)
  const swipeId = useSharedValue<string | undefined>(undefined);
  const swipeX = useSharedValue(0);
  const replyToSwiped = (id: string) => {
    const message = messages.find((item) => item.id === id);
    if (!message) return;
    onReplyMessage(message);
    if (useHapticsStore.getState().enabled)
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  const swipe = Gesture.Pan()
    .activeOffsetX(-MESSAGE_SWIPE_START)
    .failOffsetX(MESSAGE_SWIPE_START)
    .failOffsetY([-MESSAGE_SWIPE_START, MESSAGE_SWIPE_START])
    .onStart(() => {
      swipeId.value = touchedId.value;
    })
    .onUpdate((event) => {
      // half the finger's way, as the old Swipeable's friction 2
      swipeX.value = Math.min(event.translationX / 2, 0);
    })
    .onEnd((event) => {
      const id = swipeId.value;
      if (id && event.translationX / 2 <= -MESSAGE_REPLY_SWIPE)
        scheduleOnRN(replyToSwiped, id);
    })
    .onFinalize(() => {
      swipeX.value = withSpring(0);
    });

  // a double tap anywhere on a message's row reacts with the quick reaction or takes the viewer's back;
  // the bubble bumps either way, as on a chip or a menu reaction
  const { react, isReacting } = useReactToChatMessage();
  const [bumpedId, setBumpedId] = useState<string>();
  const handleReact = (
    message: ApiChatMessage,
    emoji: ChatReactionEmoji | null,
  ) => {
    setBumpedId(message.id);
    return react(message, emoji);
  };
  const handleBumpEnd = () => setBumpedId(undefined);
  const handleDoubleTap = () => {
    const message = messages.find(({ id }) => id === touchedId.value);
    if (
      !message ||
      !canDoubleTapChatMessage(message) ||
      // the second tap on a chip, whose first already reacted
      isReacting(message.id)
    )
      return;
    return handleReact(
      message,
      myChatReaction(message) ? null : CHAT_QUICK_REACTION,
    );
  };
  // the second tap within 250ms, as Telegram counts it: the single tap below waits this long to close
  // the keyboard, not the library's 500
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(MESSAGE_DOUBLE_TAP_DELAY)
    .runOnJS(true)
    .onEnd((_event, success) => success && handleDoubleTap());
  // a single tap on a row closes the keyboard, once the double tap is sure not to come: the rows claim
  // their touches (Message), so the list's own tap-to-close never sees them
  const singleTap = Gesture.Tap().runOnJS(true).onEnd(Keyboard.dismiss);
  const gesture = Gesture.Race(swipe, Gesture.Exclusive(doubleTap, singleTap));

  const spinner = (
    <View style={styles.older}>
      <UISpinner />
    </View>
  );
  return (
    // the moved list stays clipped to its own frame, under the header rather than over it
    <View style={styles.thread}>
      <GestureDetector gesture={gesture}>
        <Animated.View
          onStartShouldSetResponderCapture={handleTouchCapture}
          style={[styles.thread, trayStyle]}
        >
          <FlashList
            ref={ref}
            inverted
            maintainVisibleContentPosition={{ disabled: !onStartReached }}
            renderScrollComponent={renderScrollComponent}
            data={messages}
            keyExtractor={(message) => message.clientId ?? message.id}
            // a sent text never takes a cell an incoming photo left, which showed its emptied frame for a frame
            getItemType={(message) =>
              `${message.sender.id === myId}-${Boolean(message.attachments?.length)}`
            }
            onEndReached={onEndReached}
            onStartReached={onStartReached}
            overrideProps={{
              onEndVisible: onLatestVisible,
              freeze: isKeyboardFrozen,
            }}
            // the inverted list's header is its bottom, under the newest message
            ListHeaderComponent={isFetchingNewer ? spinner : null}
            // the inverted list's footer is its top, above the oldest message
            ListFooterComponent={isFetchingOlder ? spinner : null}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list(composerHeight)}
            renderItem={({ item, index }) => (
              <Message
                message={item}
                // the message shown above this one is the older one, next in the array
                isNewDay={startsChatDay(item, messages[index + 1])}
                // and the one below it is the newer one, before it
                isRunStart={startsChatRun(item, messages[index + 1])}
                isMine={item.sender.id === myId}
                isGroup={isGroup}
                colorHue={
                  item.sender.id === myId
                    ? myColorHue
                    : item.sender.style?.messageHue
                }
                isRead={item.seq <= peerReadSeq}
                onDelete={onDeleteMessage}
                onReport={onReportMessage}
                onPhotoError={onPhotoError}
                isHighlighted={item.id === highlightedId}
                onHighlightEnd={onHighlightEnd}
                isDeleting={item.id === deletingId}
                repliedMessage={
                  item.replyTo
                    ? messages.find(({ id }) => id === item.replyTo?.id)
                    : undefined
                }
                onReply={onReplyMessage}
                onReplyQuotePress={onReplyQuotePress}
                onForward={onForwardMessage}
                onEdit={onEditMessage}
                onPollVotersPress={onPollVotersPress}
                onReactionsPress={onReactionsPress}
                onReact={handleReact}
                isBumped={item.id === bumpedId}
                onBumpEnd={handleBumpEnd}
                onTouch={handleMessageTouch}
                swipeId={swipeId}
                swipeX={swipeX}
              />
            )}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  thread: {
    flex: 1,
    overflow: "hidden",
  },
  // the list is flipped: its top padding is the room left under the newest message for the composer
  list: (composerHeight: number) => ({
    paddingTop: composerHeight + theme.vs(8),
  }),
  older: {
    alignItems: "center",
    paddingVertical: theme.vs(12),
  },
}));
