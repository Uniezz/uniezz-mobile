import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import type { StaffRole } from "@/@types";
import { STAFF_BADGE_LOGO, staffRoleLabel } from "@/utils";
import { UIText } from "./UIText";

type UIStaffBadgeProps = UnistylesVariants<typeof styles> & {
  /** the student's staff role; nothing shows without one */
  staff: StaffRole | null | undefined;
};

// the uniezz logo and the student's role, such as "Moderator", beside the name of someone from the team
export const UIStaffBadge = ({ staff, size = "md" }: UIStaffBadgeProps) => {
  const { t } = useTranslation();
  styles.useVariants({ size });
  const role = staffRoleLabel(staff, t);
  if (!role) return null;
  return (
    <View style={styles.badge}>
      <Image source={STAFF_BADGE_LOGO} style={styles.logo} />
      <UIText
        size={size === "lg" ? "sm" : "xxs"}
        weight="semibold"
        color="link"
        numberOfLines={1}
      >
        {role}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // a pill in the light purple of links, so it never reads as a button
  badge: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.lavender15,
    variants: {
      size: {
        sm: {
          gap: theme.s(3),
          paddingVertical: theme.vs(2),
          paddingLeft: theme.s(3),
          paddingRight: theme.s(6),
        },
        md: {
          gap: theme.s(4),
          paddingVertical: theme.vs(3),
          paddingLeft: theme.s(4),
          paddingRight: theme.s(7),
        },
        lg: {
          gap: theme.s(5),
          paddingVertical: theme.vs(4),
          paddingLeft: theme.s(5),
          paddingRight: theme.s(9),
        },
      },
    },
  },
  logo: {
    variants: {
      size: {
        sm: {
          width: theme.vs(12),
          height: theme.vs(12),
          borderRadius: theme.vs(3),
        },
        md: {
          width: theme.vs(14),
          height: theme.vs(14),
          borderRadius: theme.vs(4),
        },
        lg: {
          width: theme.vs(18),
          height: theme.vs(18),
          borderRadius: theme.vs(5),
        },
      },
    },
  },
}));
