import type { ComponentProps } from "react";
import { TextInput } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { Icon } from "./icons";
import { UIGlass } from "./UIGlass";
import { UIPressable } from "./UIPressable";

const ThemedTextInput = withUnistyles(TextInput, (theme) => ({
  placeholderTextColor: theme.colors.white60,
  selectionColor: theme.colors.white,
}));

type UISearchProps = Omit<ComponentProps<typeof TextInput>, "style"> & {
  /** runs the search; shows a submit button on the right and fires on the keyboard's search key */
  onSubmit?: () => void;
  /** accessibility label of the submit button */
  submitLabel?: string;
};

export function UISearch({ onSubmit, submitLabel, ...props }: UISearchProps) {
  return (
    <UIGlass radius={999} style={styles.container}>
      <Icon
        name="search"
        size={19}
        uniProps={(theme) => ({ color: theme.colors.white60 })}
      />
      <ThemedTextInput
        allowFontScaling={false}
        {...props}
        accessibilityRole="search"
        autoCorrect={false}
        // the caller closes the keyboard once the search is valid; a rejected one keeps the field open
        submitBehavior="submit"
        onSubmitEditing={onSubmit}
        style={styles.input}
      />
      {onSubmit ? (
        <UIPressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          onPress={onSubmit}
          style={styles.submit}
        >
          {/* a magnifier, as on the keyboard's search key, so it doesn't read as Send */}
          <Icon
            name="search"
            size={18}
            uniProps={(theme) => ({ color: theme.colors.ink })}
          />
        </UIPressable>
      ) : null}
    </UIGlass>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    paddingHorizontal: theme.s(14),
    height: theme.vs(44),
  },
  submit: {
    width: theme.vs(30),
    height: theme.vs(30),
    marginRight: -theme.s(7),
    borderRadius: theme.vs(15),
    backgroundColor: theme.colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    height: "100%",
    color: theme.colors.white,
    fontFamily: theme.fonts.Geist,
    fontSize: theme.vs(15),
    textAlignVertical: "center",
  },
}));
