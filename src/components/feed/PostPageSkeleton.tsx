import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeletonRow } from "@/ui";
import { PostCardSkeleton } from "./PostCardSkeleton";

// the post screen while it loads: the post and its first comments, the same whether the pager or the page waits
export const PostPageSkeleton = () => (
  <View style={styles.page}>
    <PostCardSkeleton />
    <UISkeletonRow avatarSize="sm" count={4} />
  </View>
);

const styles = StyleSheet.create((theme) => ({
  // PostPage's gap under the card
  page: { gap: theme.vs(16) },
}));
