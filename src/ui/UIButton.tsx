import { ReactNode } from "react";
import { PressableProps, View } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { UIPressable } from "./UIPressable";

type UIButtonProps = UnistylesVariants<typeof styles> & {
  children: ReactNode;
} & PressableProps;

export const UIButton = ({
  children,
  size,
  type,
  disabled,
  style,
  radius,
  ...props
}: UIButtonProps) => {
  styles.useVariants({ size, type, radius });
  // disabled, a solid button dims under an ink layer instead of turning see-through over scrolling content
  const isSolid = type !== "secondary" && type !== "ghost";
  const isDimmed = !!disabled && isSolid;

  return (
    <UIPressable
      {...props}
      disabled={disabled}
      style={(state) => [
        styles.button(state.pressed, !!disabled && !isSolid),
        typeof style === "function" ? style(state) : style,
      ]}
    >
      {children}
      {isDimmed ? <View style={styles.dim} /> : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  button: (pressed: boolean, isFaded: boolean) => ({
    width: "100%",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    variants: {
      size: {
        sm: { height: theme.vs(31) },
        default: { height: theme.vs(47) },
        rg: { height: theme.vs(56) },
      },
      type: {
        default: {
          backgroundColor: theme.colors.white,
        },
        secondary: {
          backgroundColor: theme.colors.white5,
          borderWidth: 1,
          borderColor: theme.colors.white10,
        },
        brand: {
          backgroundColor: theme.colors.blue,
        },
        danger: {
          backgroundColor: theme.colors.red,
        },
        ghost: {
          backgroundColor: "transparent",
        },
      },
      radius: {
        sm: {
          borderRadius: theme.vs(14),
        },
        default: {
          borderRadius: theme.vs(999),
        },
        md: {
          borderRadius: theme.vs(16),
        },
      },
    },
    opacity: isFaded ? 0.5 : pressed ? 0.9 : 1,
  }),
  // the look of 50% opacity over the ink page, kept opaque
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.ink50,
  },
}));
