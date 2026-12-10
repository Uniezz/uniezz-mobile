import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeleton } from "@/ui";
import { DormPhotosSkeleton } from "./DormPhotosSkeleton";
import { DormReviewSkeleton } from "./DormReviewSkeleton";

// a dorm's page while it loads, shaped like it: the photos, the address line, the reviews
// heading with the students' average, and a few reviews
export function DormPageSkeleton() {
  return (
    <View style={styles.page}>
      <DormPhotosSkeleton />
      <View style={styles.about}>
        <UISkeleton width="80%" height={12} borderRadius={6} />
        <View style={styles.heading}>
          <UISkeleton width={70} height={16} borderRadius={8} />
          <UISkeleton width={48} height={24} borderRadius={8} />
        </View>
        <DormReviewSkeleton count={3} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // the dorm page's own spacing
  page: { gap: theme.vs(12) },
  about: {
    paddingHorizontal: theme.s(16),
    gap: theme.vs(10),
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
}));
