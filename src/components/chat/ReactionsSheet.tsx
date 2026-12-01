import {
  BottomSheetScrollView,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, type ScrollViewProps, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatReactionCount, ChatReactionEmoji } from "@/@types";
import { useChatReactions } from "@/hooks";
import { UIBottomSheet, UIChip, UIEmpty, UIQueryError, UISpinner } from "@/ui";
import { formatCompactCount } from "@/utils";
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

// who reacted to a message, latest first: All, then one chip per emoji with its count. Opened from a
// long press on a reaction under the message, on that emoji
export const ReactionsSheet = ({
  ref,
  messageId,
  reactions,
  emoji,
  onEmojiChange,
}: ReactionsSheetProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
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
    <UIBottomSheet ref={ref} title={t("chat.reactions")} snapPoints={["60%"]}>
      <View style={styles.sheet}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsRow}
          contentContainerStyle={styles.chips}
        >
          <UIChip
            label={`${t("app.all")} ${formatCompactCount(total, locale)}`}
            selected={!emoji}
            onPress={handleAllPress}
          />
          {reactions.map((reaction) => {
            const handlePress = () =>
              onEmojiChange(reaction.emoji as ChatReactionEmoji);
            return (
              <UIChip
                key={reaction.emoji}
                label={`${reaction.emoji} ${formatCompactCount(reaction.count, locale)}`}
                selected={emoji === reaction.emoji}
                onPress={handlePress}
              />
            );
          })}
        </ScrollView>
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
          renderItem={({ item, index }) => (
            <ReactionRow
              reaction={item}
              isFirst={index === 0}
              isLast={index === students.length - 1}
            />
          )}
        />
      </View>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  sheet: { flex: 1 },
  chipsRow: { flexGrow: 0 },
  chips: {
    gap: theme.s(6),
    paddingHorizontal: theme.s(16),
    paddingVertical: theme.vs(12),
  },
  list: { flex: 1 },
  content: {
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(16) + rt.insets.bottom,
  },
}));
