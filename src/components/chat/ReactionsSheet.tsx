import {
  BottomSheetScrollView,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { type ScrollViewProps, View } from "react-native";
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
import { formatCompactCount } from "@/utils";
import { ChatStudentRow } from "./ChatStudentRow";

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

  const handleAllPress = () => onEmojiChange(undefined);
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  return (
    // two fixed heights to drag between, so the chips stay pinned over a list that fills the rest
    <UIBottomSheet
      ref={ref}
      title={t("chat.reactions")}
      snapPoints={["60%", "80%"]}
      enableDynamicSizing={false}
    >
      <View style={styles.sheet}>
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
        <FlashList
          style={styles.list}
          data={students}
          keyExtractor={(reaction) =>
            `${reaction.student.id ?? ""}${reaction.reactedAt}`
          }
          renderScrollComponent={SheetScrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          onEndReached={handleEndReached}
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
          renderItem={({ item }) => (
            <ChatStudentRow student={item.student} emoji={item.emoji} />
          )}
        />
      </View>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  sheet: { flex: 1 },
  // the chips scroll under the fades, as in UIFilterRow
  chipsRow: { flexGrow: 0 },
  chips: {
    gap: theme.s(6),
    paddingHorizontal: theme.s(8),
    paddingVertical: theme.vs(12),
  },
  list: { flex: 1 },
  content: {
    paddingHorizontal: theme.s(8),
    paddingBottom: theme.vs(16) + rt.insets.bottom,
  },
}));
