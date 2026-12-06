import { ReactNode } from "react";
import { PressableProps, View } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { UIPressable } from "./UIPressable";
import { UISpinner } from "./UISpinner";

type UIButtonProps = UnistylesVariants<typeof styles> & {
  children: ReactNode;
  /** a spinner over the label while the action runs; the button is disabled and keeps its size */
  loading?: boolean;
} & PressableProps;

export const UIButton = ({
  children,
  size,
  type,
  disabled,
  style,
  radius,
  loading = false,
  ...props
}: UIButtonProps) => {
  styles.useVariants({ size, type, radius });
  // disabled, a solid button dims under an ink layer instead of turning see-through over scrolling content
  const isSolid = type !== "secondary" && type !== "ghost";
  // loading keeps the full colour, so the spinner reads as progress rather than a dead button
  const isDimmed = !!disabled && !loading && isSolid;
  // the label stays laid out under the spinner, so the button keeps its size
  const isLightFill = type === undefined || type === "coin";

  return (
    <UIPressable
      {...props}
      disabled={disabled || loading}
      accessibilityState={{ ...props.accessibilityState, busy: loading }}
      style={(state) => [
        styles.button(state.pressed, !!disabled && !loading && !isSolid),
        typeof style === "function" ? style(state) : style,
      ]}
    >
      {loading ? <View style={styles.hidden}>{children}</View> : children}
      {isDimmed ? <View style={styles.dim} /> : null}
      {loading ? (
        <View style={styles.spinner}>
          <UISpinner tone={isLightFill ? "dark" : "light"} />
        </View>
      ) : null}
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
          backgroundColor: theme.colors.purple,
        },
        // coins to earn, e.g. applying an invite code
        coin: {
          backgroundColor: theme.colors.amber,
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
  hidden: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
    opacity: 0,
  },
  spinner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  // the look of 50% opacity over the ink page, kept opaque
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.ink50,
  },
}));
