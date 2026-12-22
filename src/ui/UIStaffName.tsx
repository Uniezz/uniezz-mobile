import type { ComponentProps, ReactNode } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { StaffRole } from "@/@types";
import { UIStaffBadge } from "./UIStaffBadge";
import { UIStudentName } from "./UIStudentName";
import type { UIText } from "./UIText";

type UIStaffNameProps = Pick<
  ComponentProps<typeof UIText>,
  "size" | "weight" | "color"
> & {
  name: string;
  /** the student, for their staff role and the colour and badge they bought; without them just the name */
  staff: StaffRole | null | undefined;
  badgeSize?: ComponentProps<typeof UIStaffBadge>["size"];
  style?: StyleProp<ViewStyle>;
  /** after the badge, e.g. the verified tick */
  children?: ReactNode;
};

// a student's name on one line, as they bought it, with their staff badge after it; a long name ends in an ellipsis, the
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
    <UIStudentName
      name={name}
      look={staff?.style}
      size={size}
      weight={weight}
      color={color}
      numberOfLines={1}
      style={styles.name}
    />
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
