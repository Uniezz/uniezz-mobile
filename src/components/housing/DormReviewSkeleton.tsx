import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeleton, UISkeletonText } from "@/ui";

type DormReviewSkeletonProps = {
  /** stacked reviews while the first page loads */
  count?: number;
};

// a dorm review while it loads, shaped like DormReviewItem: its stars, two lines and the date
export function DormReviewSkeleton({ count = 1 }: DormReviewSkeletonProps) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.item}>
          <UISkeleton width={96} height={16} borderRadius={8} />
          <UISkeletonText />
          <UISkeleton width={72} height={10} borderRadius={5} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // DormReviewItem's spacing; the page pads the edges
  list: { gap: theme.vs(18) },
  item: { gap: theme.vs(8) },
}));
