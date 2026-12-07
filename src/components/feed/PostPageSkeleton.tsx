import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeleton, UISkeletonRow, UISkeletonText } from "@/ui";

// the post screen while it loads, shaped like PostCard: the photo square across the screen, the actions
// (like, comments, save, share at the end), the caption clamped to 3 lines, then the comments heading and
// the first comments. The author waits in the screen's header
export const PostPageSkeleton = () => (
  <View style={styles.page}>
    <View style={styles.square}>
      <UISkeleton width="100%" height="100%" borderRadius={0} />
    </View>
    <View style={styles.actions}>
      <UISkeleton width={36} height={16} borderRadius={8} />
      <UISkeleton width={36} height={16} borderRadius={8} />
      <UISkeleton width={16} height={16} borderRadius={8} />
      <View style={styles.grow} />
      <UISkeleton width={16} height={16} borderRadius={8} />
    </View>
    <View style={styles.caption}>
      <UISkeleton width="60%" height={22} borderRadius={8} />
      <UISkeletonText lines={3} />
      <UISkeleton width="40%" height={14} borderRadius={7} />
    </View>
    <UISkeleton width={140} height={22} borderRadius={8} />
    <UISkeletonRow avatarSize="sm" count={3} />
  </View>
);

const styles = StyleSheet.create((theme) => ({
  // PostCard's and PostPage's gaps
  page: { gap: theme.vs(16) },
  // past the page's 16pt padding, as PostMedia
  square: {
    aspectRatio: 1,
    marginHorizontal: -theme.s(16),
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(18),
  },
  grow: { flex: 1 },
  caption: { gap: theme.vs(8) },
}));
