import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISkeleton } from "./UISkeleton";

// UIAvatar's sizes, in design points
const AVATAR_SIZES = { sm: 32, default: 40, lg: 48 } as const;

type UISkeletonRowProps = {
  /** the avatar size of the row it stands in for, as UIAvatar's `size` */
  avatarSize?: keyof typeof AVATAR_SIZES;
  /** stacked copies, e.g. a screenful while the list loads */
  count?: number;
};

// a placeholder plain list row: an avatar and a name over a shorter detail line
export function UISkeletonRow({
  avatarSize = "default",
  count = 1,
}: UISkeletonRowProps) {
  const size = AVATAR_SIZES[avatarSize];

  return (
    <View>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          <UISkeleton width={size} height={size} borderRadius={size / 2} />
          <View style={styles.text}>
            <UISkeleton height={12} borderRadius={6} width="45%" />
            <UISkeleton height={10} borderRadius={5} width="70%" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: { flex: 1, gap: theme.vs(8) },
}));
