import { ReactNode } from "react";
import { Text, TextProps } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";

type UITextProps = UnistylesVariants<typeof styles> & {
  children: ReactNode;
} & TextProps;

export const UIText = ({
  children,
  size,
  color,
  weight,
  emoji,
  style,
  allowFontScaling = false,
  ...props
}: UITextProps) => {
  styles.useVariants({ size, color, weight, emoji });
  return (
    <Text
      allowFontScaling={allowFontScaling}
      style={[styles.text, style]}
      {...props}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create((theme) => ({
  text: {
    fontFamily: theme.fonts.Geist,
    variants: {
      size: {
        xxs: { fontSize: theme.vs(11) },
        xs: { fontSize: theme.vs(12) },
        sm: { fontSize: theme.vs(13) },
        body: { fontSize: theme.vs(14) },
        default: { fontSize: theme.vs(15) },
        rg: { fontSize: theme.vs(16) },
        md: { fontSize: theme.vs(17) },
        title3: { fontSize: theme.vs(18), letterSpacing: -0.4 },
        title2: { fontSize: theme.vs(20) },
        lg: { fontSize: theme.vs(21), letterSpacing: -0.6 },
        title1: { fontSize: theme.vs(26), letterSpacing: -0.6 },
        xl: { fontSize: theme.vs(30), letterSpacing: -1 },
        xxl: { fontSize: theme.vs(34), letterSpacing: -1.2 },
        display: { fontSize: theme.vs(40), letterSpacing: -1.2 },
      },
      color: {
        default: { color: theme.colors.white },
        soft: { color: theme.colors.white80 },
        secondary: { color: theme.colors.white60 },
        gray: { color: theme.colors.white40 },
        brand: { color: theme.colors.purple },
        purple: { color: theme.colors.purple },
        link: { color: theme.colors.lavender },
        error: { color: theme.colors.red },
        success: { color: theme.colors.green },
        // a heads-up that is not an error, e.g. the last way the student signed in
        amber: { color: theme.colors.amber },
        white: { color: theme.colors.white },
        black: { color: theme.colors.ink },
      },
      weight: {
        light: {
          fontWeight: "300",
        },
        default: {
          fontWeight: "400",
        },
        medium: {
          fontWeight: "500",
        },
        semibold: {
          fontWeight: "600",
        },
        bold: {
          fontWeight: "700",
        },
        extrabold: {
          fontWeight: "800",
        },
      },
      // for text that is only an emoji: iOS cuts its right edge off, by the big sizes' tight spacing and as it is
      // drawn a little wider than its box. Stays last, over size
      emoji: { true: { letterSpacing: 0, paddingHorizontal: 2 } },
    },
  },
}));
