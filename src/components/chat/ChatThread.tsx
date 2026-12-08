import { FlashList, FlashListRef } from "@shopify/flash-list";
import { Ref, useCallback } from "react";
import { ScrollViewProps, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { KeyboardChatScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage, ChatReactionEmoji } from "@/@types";
import { UISpinner } from "@/ui";
import { endsChatRun, startsChatDay } from "@/utils";
import { Message } from "./Message";

// lifts the latest messages with the keyboard, like the post comments; inverted, as the list is.
// The list ends above the home indicator (UIPage pads it), which the keyboard already covers
const ThreadScrollView = (
  props: ScrollViewProps & { extraContentPadding?: SharedValue<number> },
) => {
  const { bottom } = useSafeAreaInsets();
  return <KeyboardChatScrollView {...props} inverted offset={bottom} />;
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
  /** names for the ids system messages carry, e.g. the group's members */
  names?: ReadonlyMap<string, string>;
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
  names,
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
  return (
    // the moved list stays clipped to its own frame, under the header rather than over it
    <View style={styles.thread}>
      <Animated.View style={[styles.thread, trayStyle]}>
        <FlashList
          ref={ref}
          inverted
          maintainVisibleContentPosition={{ disabled: !onStartReached }}
          renderScrollComponent={renderScrollComponent}
          data={messages}
          keyExtractor={(message) => message.clientId ?? message.id}
          onEndReached={onEndReached}
          onStartReached={onStartReached}
          overrideProps={{
            onEndVisible: onLatestVisible,
            freeze: isKeyboardFrozen,
          }}
          // the inverted list's header is its bottom, under the newest message
          ListHeaderComponent={
            isFetchingNewer ? (
              <View style={styles.older}>
                <UISpinner />
              </View>
            ) : null
          }
          // the inverted list's footer is its top, above the oldest message
          ListFooterComponent={
            isFetchingOlder ? (
              <View style={styles.older}>
                <UISpinner />
              </View>
            ) : null
          }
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
              isRunEnd={endsChatRun(item, messages[index - 1])}
              isMine={item.sender.id === myId}
              isGroup={isGroup}
              names={names}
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
              onReactionsPress={onReactionsPress}
            />
          )}
        />
      </Animated.View>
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
