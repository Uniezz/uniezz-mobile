import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { FlashList } from "@shopify/flash-list";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { useFeedPostLikes } from "@/hooks";
import {
  UIBottomSheet,
  UIEmpty,
  UIQueryError,
  UISheetScrollView,
  UISpinner,
} from "@/ui";
// the file, not the @/components/meet barrel: meet imports this feature back
import { StudentRow } from "@/components/meet/StudentRow";

// its own component, so the likes are asked for only when the sheet opens
const PostLikesList = ({ postId }: { postId: string }) => {
  const { t } = useTranslation();
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeedPostLikes(postId);
  const likes = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  return (
    <FlashList
      style={styles.list}
      data={likes}
      keyExtractor={({ student }) => student.id}
      renderScrollComponent={UISheetScrollView}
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
      renderItem={({ item }) => <StudentRow student={item.student} />}
    />
  );
};

type PostLikesSheetProps = {
  ref: Ref<BottomSheetModal>;
  postId: string;
};

// who liked a post, opened from its like count
export const PostLikesSheet = ({ ref, postId }: PostLikesSheetProps) => {
  const { t } = useTranslation();

  return (
    // fixed heights: the list needs a bounded one, and does not jump as it loads
    <UIBottomSheet
      ref={ref}
      title={t("feed.likes")}
      snapPoints={["60%", "80%"]}
      enableDynamicSizing={false}
    >
      <PostLikesList postId={postId} />
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  list: { flex: 1 },
  content: {
    paddingHorizontal: theme.s(8),
    paddingBottom: theme.vs(16) + rt.insets.bottom,
  },
}));
