import { ScrollView } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeleton } from "@/ui";

// a dorm's photo strip while it loads, the size of its photos, so the page does not jump when they come
export function DormPhotosSkeleton() {
  return (
    <ScrollView
      horizontal
      scrollEnabled={false}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.photos}
    >
      <UISkeleton width={220} height={165} borderRadius={14} />
      <UISkeleton width={220} height={165} borderRadius={14} />
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  // the dorm page's photo strip
  photos: {
    paddingHorizontal: theme.s(16),
    gap: theme.s(8),
  },
}));
