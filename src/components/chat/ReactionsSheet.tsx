import {
  BottomSheetScrollView,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import { type Ref, useState } from "react";
import { useTranslation } from "react-i18next";
import { type ScrollViewProps, useWindowDimensions } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatReactionCount, ChatReactionEmoji } from "@/@types";
import { useChatReactions } from "@/hooks";
import {
  UIBottomSheet,
  UIChip,
  UIEmpty,
  UIFadeScrollView,
  UIQueryError,
  UISpinner,
} from "@/ui";
import { formatCompactCount, SHEET_MAX_HEIGHT_RATIO } from "@/utils";
import { ReactionRow } from "./ReactionRow";

// FlashList scrolls through the sheet's own scroll view, so the list and the sheet's drag work
// together, as in ShareToChatSheet
const SheetScrollView = ({
  data: _data,
  children,
  ...props
}: ScrollViewProps & { data?: unknown }) => (
  <BottomSheetScrollView {...props}>{children}</BottomSheetScrollView>
);

type ReactionsSheetProps = {
  ref: Ref<BottomSheetModal>;
  /** the message whose reactions are listed; empty while the sheet is closed */
  messageId: string;
  /** the counts under the message, for the chips */
  reactions: ApiChatReactionCount[];
  /** the chip picked: one emoji, or all of them */
  emoji?: ChatReactionEmoji;
  onEmojiChange: (emoji?: ChatReactionEmoji) => void;
};

// who reacted to a message, latest first: All, then one chip per emoji with its count. Opened from the
// message menu's Reactions, on All
export const ReactionsSheet = ({
  ref,
  messageId,
  reactions,
  emoji,
  onEmojiChange,
}: ReactionsSheetProps) => {
  const { t } = useTranslation();
  const total = reactions.reduce((sum, { count }) => sum + count, 0);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useChatReactions(messageId, emoji);
  const students = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  // the sheet sizes to its content, and a FlashList needs a bounded height: the list takes its content's
  // height, up to the sheet's cap, and scrolls (virtualized) past that. The chips are its header: the
  // sheet's scroll view reports its own content as the sheet's height, so anything outside it was cut
  const { height } = useWindowDimensions();
  const [rowsHeight, setRowsHeight] = useState(0);
  const listHeight = Math.min(rowsHeight, height * SHEET_MAX_HEIGHT_RATIO);
  const handleContentSizeChange = (_width: number, contentHeight: number) =>
    setRowsHeight(contentHeight);
  const handleAllPress = () => onEmojiChange(undefined);
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  return (
    <UIBottomSheet ref={ref} title={t("chat.reactions")}>
      <FlashList
        style={styles.list(listHeight)}
        onContentSizeChange={handleContentSizeChange}
        data={students}
        keyExtractor={(reaction) =>
          `${reaction.student.id ?? ""}${reaction.reactedAt}`
        }
        renderScrollComponent={SheetScrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        onEndReached={handleEndReached}
        ListHeaderComponent={
          <UIFadeScrollView
            horizontal
            fadeColor="surface"
            showsHorizontalScrollIndicator={false}
            style={styles.chipsRow}
            contentContainerStyle={styles.chips}
          >
            <UIChip
              label={`${t("app.all")} ${formatCompactCount(total)}`}
              selected={!emoji}
              onPress={handleAllPress}
            />
            {reactions.map((reaction) => {
              const handlePress = () =>
                onEmojiChange(reaction.emoji as ChatReactionEmoji);
              return (
                <UIChip
                  key={reaction.emoji}
                  label={`${reaction.emoji} ${formatCompactCount(reaction.count)}`}
                  selected={emoji === reaction.emoji}
                  onPress={handlePress}
                />
              );
            })}
          </UIFadeScrollView>
        }
        ListEmptyComponent={
          isPending ? (
            <UISpinner />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : (
            <UIEmpty message={t("app.empty")} />
          )
        }
        ListFooterComponent={isFetchingNextPage ? <UISpinner /> : null}
        renderItem={({ item }) => <ReactionRow reaction={item} />}
      />
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  // edge to edge across the list's side padding; the chips scroll under the fades, as in UIFilterRow
  chipsRow: { flexGrow: 0, marginHorizontal: -theme.s(16) },
  chips: {
    gap: theme.s(6),
    paddingHorizontal: theme.s(16),
    paddingVertical: theme.vs(12),
  },
  list: (listHeight: number) => ({ height: listHeight }),
  content: {
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(16) + rt.insets.bottom,
  },
}));
