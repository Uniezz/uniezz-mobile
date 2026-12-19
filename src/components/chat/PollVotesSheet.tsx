import {
  BottomSheetScrollView,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { type ScrollViewProps } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage } from "@/@types";
import { useChatPollVoters, useChatPollVotes } from "@/hooks";
import { UIEmpty, UIFormSheet, UIQueryError, UISpinner, UIText } from "@/ui";
import { ChatStudentRow } from "./ChatStudentRow";
import { PollVoteOption } from "./PollVoteOption";

// FlashList scrolls through the sheet's own scroll view, so the list and the sheet's drag work
// together, as in ShareToChatSheet
const SheetScrollView = ({
  data: _data,
  children,
  ...props
}: ScrollViewProps & { data?: unknown }) => (
  <BottomSheetScrollView {...props}>{children}</BottomSheetScrollView>
);

type PollVotesSheetProps = {
  ref: Ref<BottomSheetModal>;
  /** the poll message whose votes are listed; empty while the sheet is closed */
  messageId: string;
  /** the poll as the thread holds it, so a vote arriving meanwhile shows in its counts */
  poll?: ApiChatMessage["poll"];
  /** the option whose voters are open; none shows the list of options */
  optionId?: number;
  onOptionChange: (optionId?: number) => void;
};

// who chose what in a public poll, opened from its voter count. First the options, each with its full text,
// the latest voters' avatars and its count; a tap opens everyone who chose it, latest first, loading more
// near the end, with a back chevron to the options
export const PollVotesSheet = ({
  ref,
  messageId,
  poll,
  optionId,
  onOptionChange,
}: PollVotesSheetProps) => {
  const { t } = useTranslation();
  const options = poll?.options ?? [];
  const picked = options.find(({ id }) => id === optionId);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useChatPollVotes(messageId, picked?.id);
  const votes = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const { data: optionVoters } = useChatPollVoters(messageId, !picked);
  const votersOf = (id: number) =>
    optionVoters?.options?.find(({ optionId }) => optionId === id)?.voters ??
    [];

  const handleOptionsPress = () => onOptionChange(undefined);
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  return (
    <UIFormSheet
      ref={ref}
      title={t("chat.votes")}
      onBackPress={picked ? handleOptionsPress : undefined}
      backLabel={t("app.back")}
      // a closed sheet opens on the options next time
      onDismiss={handleOptionsPress}
      // the few options size the sheet; an option's voters can run long, so that page is a list at the usual cap
      hasOwnScroll={Boolean(picked)}
      // the pages change the sheet's height, which made the dim flash
      isDimmed={false}
    >
      <Animated.View
        key={picked?.id ?? "options"}
        entering={FadeIn}
        style={picked ? styles.page : undefined}
      >
        {picked ? (
          <FlashList
            data={votes}
            keyExtractor={(vote) => `${vote.student.id ?? ""}${vote.votedAt}`}
            renderScrollComponent={SheetScrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            onEndReached={handleEndReached}
            ListHeaderComponent={
              <UIText color="secondary" style={styles.optionText}>
                {picked.text}
              </UIText>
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
            renderItem={({ item }) => <ChatStudentRow student={item.student} />}
          />
        ) : (
          options.map((option) => (
            <PollVoteOption
              key={option.id}
              option={option}
              totalVoters={poll?.totalVoters ?? 0}
              voters={votersOf(option.id)}
              onPress={onOptionChange}
            />
          ))
        )}
      </Animated.View>
    </UIFormSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  page: { flex: 1 },
  content: {
    paddingTop: theme.vs(8),
    paddingHorizontal: theme.s(8),
    paddingBottom: theme.vs(16) + rt.insets.bottom,
  },
  optionText: {
    paddingBottom: theme.vs(6),
  },
}));
