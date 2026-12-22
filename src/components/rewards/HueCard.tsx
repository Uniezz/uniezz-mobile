import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UICoin, UIPressable, UIText } from "@/ui";
import { formatCompactCount, HUE_TRACK } from "@/utils";

type HueCardProps = {
  title: string;
  price: number | undefined;
  /** what the colour paints, in the student's current colour */
  children: ReactNode;
  onPress: () => void;
};

// a colour on the shop's shelf, the same size as an item; the wheel under it says any hue can be picked
export const HueCard = ({ title, price, children, onPress }: HueCardProps) => (
  <UIPressable
    accessibilityRole="button"
    accessibilityLabel={price === undefined ? title : `${title}, ${price}`}
    onPress={onPress}
    style={styles.card}
  >
    <View style={styles.picture}>{children}</View>
    <View style={styles.track} />
    <UIText size="sm" weight="semibold" numberOfLines={1}>
      {title}
    </UIText>
    {price === undefined ? null : (
      <View style={styles.price}>
        <UICoin size="xs" />
        <UIText size="sm" weight="semibold">
          {formatCompactCount(price)}
        </UIText>
      </View>
    )}
  </UIPressable>
);

const styles = StyleSheet.create((theme) => ({
  card: {
    width: theme.s(140),
    alignItems: "center",
    gap: theme.vs(6),
    padding: theme.s(12),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.white10,
    backgroundColor: theme.colors.surface,
  },
  picture: {
    height: theme.vs(56),
    justifyContent: "center",
    alignItems: "center",
  },
  track: {
    alignSelf: "stretch",
    height: theme.vs(8),
    borderRadius: theme.vs(4),
    experimental_backgroundImage: HUE_TRACK,
  },
  price: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
}));
