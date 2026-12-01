import { ReactNode } from "react";
import { PressableProps } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { UIGlass } from "./UIGlass";
import { UIPressable } from "./UIPressable";
import { UISpinner } from "./UISpinner";

type UIIconButtonProps = UnistylesVariants<typeof styles> & {
  children?: ReactNode;
  /** a spinner in place of the icon while the action runs; the button is disabled */
  loading?: boolean;
} & PressableProps;

export const UIIconButton = ({
  children,
  size,
  style,
  disabled,
  loading = false,
  ...props
}: UIIconButtonProps) => {
  styles.useVariants({ size });
  return (
    <UIPressable
      style={(state) => [
        styles.iconContainer(state.pressed, !!disabled && !loading),
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}
      disabled={disabled || loading}
      accessibilityState={{ ...props.accessibilityState, busy: loading }}
    >
      <UIGlass style={styles.glass}>
        {loading ? <UISpinner /> : children}
      </UIGlass>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // rounded square, as every icon button in the v2 design
  iconContainer: (pressed: boolean, isDisabled: boolean) => ({
    borderRadius: theme.vs(12),
    variants: {
      size: {
        sm: {
          height: theme.vs(28),
          width: theme.vs(28),
        },
        default: {
          height: theme.vs(40),
          width: theme.vs(40),
        },
        lg: {
          height: theme.vs(44),
          width: theme.vs(44),
        },
        xl: {
          height: theme.vs(56),
          width: theme.vs(56),
        },
      },
    },
    opacity: isDisabled ? 0.5 : pressed ? 0.8 : 1,
  }),
  glass: {
    flex: 1,
    borderRadius: theme.vs(12),
    justifyContent: "center",
    alignItems: "center",
  },
}));
