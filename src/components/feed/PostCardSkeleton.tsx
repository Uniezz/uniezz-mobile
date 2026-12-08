import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeleton, UISkeletonText } from "@/ui";

type PostCardSkeletonProps = {
  /** stacked copies, e.g. a screenful while the feed loads */
  count?: number;
};

// a placeholder feed post, shaped like FeedPostCard with a photo: the author at the top, the title, a
// teaser and the actions at the bottom
export const PostCardSkeleton = ({ count = 1 }: PostCardSkeletonProps) => (
  <View style={styles.list}>
    {Array.from({ length: count }, (_, index) => (
      <View key={index} style={styles.card}>
        <View style={styles.author}>
          <UISkeleton width={32} height={32} borderRadius={16} />
          <View style={styles.authorText}>
            <UISkeleton width="45%" height={12} borderRadius={6} />
            <UISkeleton width="25%" height={10} borderRadius={5} />
          </View>
        </View>
        <View style={styles.bottom}>
          <UISkeleton width="70%" height={24} borderRadius={8} />
          <UISkeletonText lines={2} />
          <View style={styles.actions}>
            <UISkeleton width={36} height={16} borderRadius={8} />
            <UISkeleton width={36} height={16} borderRadius={8} />
            <View style={styles.grow} />
            <UISkeleton width={16} height={16} borderRadius={8} />
          </View>
        </View>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  // the same 16pt as between the posts
  list: { gap: theme.vs(16) },
  // FeedPostCard's surface and its height with a photo
  card: {
    minHeight: theme.vs(360),
    justifyContent: "space-between",
    padding: theme.s(16),
    borderRadius: theme.vs(24),
    borderWidth: 1,
    borderColor: theme.colors.white14,
    backgroundColor: theme.colors.white3,
  },
  author: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  authorText: {
    flex: 1,
    gap: theme.vs(6),
  },
  bottom: {
    gap: theme.vs(10),
  },
  actions: {
    flexDirection: "row",
    gap: theme.s(18),
    paddingTop: theme.vs(4),
  },
  grow: { flex: 1 },
}));
