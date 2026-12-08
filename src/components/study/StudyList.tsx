import { FlashList } from "@shopify/flash-list";
import type { ReactElement } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIEmpty, UIQueryError } from "@/ui";
import { StudyRowSkeleton } from "./StudyRowSkeleton";

type StudyListProps<T extends { id: string }> = {
  items: T[];
  renderItem: (item: T) => ReactElement;
  isPending: boolean;
  isError: boolean;
  isFetchingNextPage: boolean;
  onRefresh: () => void | Promise<unknown>;
  onEndReached: () => void;
  /** the floating screen header's height, so the list starts below it */
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /** the placeholder rows while it loads; course rows unless given */
  renderSkeleton?: (count: number) => ReactElement;
  emptyMessage?: string;
};

// one paged Study list: courses, professors or FAQ questions
export function StudyList<T extends { id: string }>({
  items,
  renderItem,
  isPending,
  isError,
  isFetchingNextPage,
  onRefresh,
  onEndReached,
  headerHeight,
  onScroll,
  renderSkeleton = (count) => <StudyRowSkeleton count={count} />,
  emptyMessage,
}: StudyListProps<T>) {
  const { t } = useTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => {
    setRefreshing(true);
    return Promise.resolve(onRefresh()).finally(() => setRefreshing(false));
  };

  return (
    <>
      <FlashList
        style={styles.list}
        data={items}
        maintainVisibleContentPosition={{ disabled: true }}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderItem(item)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        progressViewOffset={headerHeight}
        contentContainerStyle={styles.listContent(headerHeight)}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={onEndReached}
        ListEmptyComponent={
          isPending ? (
            renderSkeleton(10)
          ) : isError ? (
            <UIQueryError
              message={t("apiState.error")}
              onRetry={handleRefresh}
            />
          ) : null
        }
        ListFooterComponent={isFetchingNextPage ? renderSkeleton(1) : null}
      />
      {/* beside the list, not inside it: centred on the screen like the other tabs' cat, not under the chips */}
      {!isPending && !isError && items.length === 0 ? (
        <UIEmpty isScreenCentred message={emptyMessage ?? t("app.empty")} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  list: { flex: 1 },
  // UIPage already pads the status bar; the rest of the screen header's height (chips included) is added here
  listContent: (headerHeight: number) => ({
    // the same gap under the subtabs as on FAQ
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(12),
    // 4pt, like the Meet card: nearly edge to edge with the rounded corners still off the screen's edge
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(110),
  }),
}));
