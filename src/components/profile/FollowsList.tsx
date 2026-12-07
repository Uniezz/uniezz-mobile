import { FlashList } from "@shopify/flash-list";
import { useTranslation } from "react-i18next";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { FollowList } from "@/@types";
import { StudentRow } from "@/components/meet";
import { useFollowers, useFollowing } from "@/hooks";
import { UIEmpty, UIQueryError, UISkeletonRow } from "@/ui";

type FollowsListProps = {
  list: FollowList;
  /** whose follows; without one, the signed-in student's */
  profileId?: string;
  /** the floating screen header's height, so the list starts below it */
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

// one page of the follows screen: a student's followers or the students they follow, each with its own scroll
export function FollowsList({
  list,
  profileId,
  headerHeight,
  onScroll,
}: FollowsListProps) {
  const { t } = useTranslation();
  // both are read, so the hooks run in the same order; the screen loads both lists anyway
  const followers = useFollowers(profileId);
  const following = useFollowing(profileId);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = list === "followers" ? followers : following;
  const students = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  return (
    <FlashList
      data={students}
      keyExtractor={(student) => student.id}
      // on by default: a student followed elsewhere lands on top, and the list kept the old first row in
      // place, scrolling the new one under the pinned tabs
      maintainVisibleContentPosition={{ disabled: true }}
      onScroll={onScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.list(headerHeight)}
      onEndReached={handleEndReached}
      ListEmptyComponent={
        isPending ? (
          <UISkeletonRow count={6} />
        ) : isError ? (
          <UIQueryError message={t("apiState.error")} onRetry={refetch} />
        ) : (
          <UIEmpty message={t("follows.empty")} />
        )
      }
      ListFooterComponent={isFetchingNextPage ? <UISkeletonRow /> : null}
      renderItem={({ item }) => <StudentRow student={item} />}
    />
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  list: (headerHeight: number) => ({
    // the same gap under the subtabs as on FAQ
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(12),
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(40),
  }),
}));
