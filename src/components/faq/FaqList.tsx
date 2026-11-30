import { FlashList } from "@shopify/flash-list";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { FaqEntry } from "@/@types";
import { UIEmpty, UIQueryError } from "@/ui";
import { FaqItem } from "./FaqItem";
import { FaqItemSkeleton } from "./FaqItemSkeleton";

type FaqListProps = {
  entries: FaqEntry[];
  isPending: boolean;
  isError: boolean;
  isFetchingNextPage: boolean;
  onRefresh: () => Promise<unknown>;
  onEndReached: () => void;
  /** the student's own proposals show their status */
  hasStatus?: boolean;
  emptyMessage: string;
  /** the floating screen header's height, so the list starts below it */
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

// one FAQ page: the published questions or the student's own proposals, each with its own scroll
export function FaqList({
  entries,
  isPending,
  isError,
  isFetchingNextPage,
  onRefresh,
  onEndReached,
  hasStatus,
  emptyMessage,
  headerHeight,
  onScroll,
}: FaqListProps) {
  const { t } = useTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => {
    setRefreshing(true);
    return onRefresh().finally(() => setRefreshing(false));
  };

  return (
    <>
      <FlashList
        style={styles.list}
        data={entries}
        // on by default, it keeps a row in place when a search changes the rows above it, so clearing
        // a search could leave the list scrolled down
        maintainVisibleContentPosition={{ disabled: true }}
        keyExtractor={(entry) => entry.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        progressViewOffset={headerHeight}
        contentContainerStyle={styles.content(headerHeight)}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={onEndReached}
        ListEmptyComponent={
          isPending ? (
            <FaqItemSkeleton count={8} />
          ) : isError ? (
            <UIQueryError
              message={t("apiState.error")}
              onRetry={handleRefresh}
            />
          ) : null
        }
        ListFooterComponent={isFetchingNextPage ? <FaqItemSkeleton /> : null}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <FaqItem entry={item} hasStatus={hasStatus} />
          </View>
        )}
      />
      {/* beside the list, not inside it, so the cat centres on the screen like every other empty state */}
      {!isPending && !isError && entries.length === 0 ? (
        <UIEmpty isScreenCentred message={emptyMessage} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  list: { flex: 1 },
  // UIPage already pads the status bar; the rest of the header height is added here
  content: (headerHeight: number) => ({
    // the gap the subtabs leave above the first question
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(12),
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(110),
  }),
  cell: { paddingBottom: theme.vs(8) },
}));
