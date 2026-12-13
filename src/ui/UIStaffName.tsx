import type { ComponentProps, ReactNode } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { StaffRole } from "@/@types";
import { UIStaffBadge } from "./UIStaffBadge";
import { UIText } from "./UIText";

type UIStaffNameProps = Pick<
  ComponentProps<typeof UIText>,
  "size" | "weight" | "color"
> & {
  name: string;
  /** the student's staff role; without one this is just the name */
  staff: StaffRole | null | undefined;
  badgeSize?: ComponentProps<typeof UIStaffBadge>["size"];
  style?: StyleProp<ViewStyle>;
  /** after the badge, e.g. the verified tick */
  children?: ReactNode;
};

// a student's name on one line with their staff badge after it; a long name ends in an ellipsis, the
// badge stays whole
export const UIStaffName = ({
  name,
  staff,
  badgeSize = "sm",
  size,
  weight,
  color,
  style,
  children,
}: UIStaffNameProps) => (
  <View style={[styles.row, style]}>
    <UIText
      size={size}
      weight={weight}
      color={color}
      numberOfLines={1}
      style={styles.name}
    >
      {name}
    </UIText>
    <UIStaffBadge staff={staff} size={badgeSize} />
    {children}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: theme.s(4),
  },
  // the name gives way, the badge never does
  name: { flexShrink: 1 },
}));
