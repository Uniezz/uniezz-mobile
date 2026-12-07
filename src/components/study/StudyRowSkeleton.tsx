import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIGlass, UISkeleton } from "@/ui";

type StudyRowSkeletonProps = {
  /** stacked copies, e.g. a screenful while the list loads */
  count?: number;
};

// a placeholder course or professor card: logo, name and details, the average on the right
export const StudyRowSkeleton = ({ count = 1 }: StudyRowSkeletonProps) => (
  <View>
    {Array.from({ length: count }, (_, index) => (
      <View key={index} style={styles.cell}>
        <UIGlass radius={16} style={styles.card}>
          <UISkeleton width={32} height={32} borderRadius={8} />
          <View style={styles.text}>
            <UISkeleton width="70%" height={14} borderRadius={7} />
            <UISkeleton width="50%" height={10} borderRadius={5} />
          </View>
          <UISkeleton width={40} height={28} borderRadius={8} />
        </UIGlass>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  // StudyRow's spacing
  cell: { paddingBottom: theme.vs(8) },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.s(14),
    gap: theme.s(12),
  },
  text: { flex: 1, gap: theme.vs(8) },
}));
