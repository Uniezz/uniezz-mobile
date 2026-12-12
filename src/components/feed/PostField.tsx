import type { ComponentProps } from "react";
import { TextInput, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { UICharCounter, UIText } from "@/ui";
import { NATIVE_MAX_LENGTH_FACTOR } from "@/utils";

const ThemedTextInput = withUnistyles(TextInput, (theme) => ({
  placeholderTextColor: theme.colors.white60,
  selectionColor: theme.colors.white,
}));

type PostFieldProps = {
  label: string;
  value: string;
  /** the limit as the server counts it, shown by UICharCounter */
  maxChars: number;
  errorText?: string;
  tall?: boolean;
} & Omit<ComponentProps<typeof TextInput>, "style">;

export const PostField = ({
  label,
  value,
  maxChars,
  errorText,
  tall,
  ...props
}: PostFieldProps) => {
  return (
    <View style={styles.field}>
      <View style={styles.top}>
        <UIText size="sm" weight="semibold" color="soft">
          {label}
        </UIText>
        {/* the error takes the counter's place, so it never pushes the fields below */}
        {errorText ? (
          <UIText
            size="xs"
            weight="semibold"
            color="error"
            style={styles.error}
          >
            {errorText}
          </UIText>
        ) : (
          <UICharCounter value={value} max={maxChars} />
        )}
      </View>
      <ThemedTextInput
        allowFontScaling={false}
        {...props}
        value={value}
        maxLength={maxChars * NATIVE_MAX_LENGTH_FACTOR}
        multiline={tall || props.multiline}
        style={styles.input(Boolean(errorText), Boolean(tall))}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.vs(8),
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.s(8),
    paddingHorizontal: theme.s(4),
  },
  error: {
    flexShrink: 1,
    textAlign: "right",
  },
  input: (error: boolean, tall: boolean) => ({
    height: tall ? theme.vs(168) : undefined,
    borderRadius: theme.vs(12),
    borderWidth: 1,
    borderColor: error ? theme.colors.red : theme.colors.white12,
    backgroundColor: theme.colors.white3,
    paddingVertical: theme.vs(16),
    paddingHorizontal: theme.s(16),
    color: theme.colors.white,
    fontFamily: theme.fonts.Geist,
    fontSize: theme.vs(16),
    // iOS draws single-line text off-centre (and away from the placeholder) when lineHeight is set
    lineHeight: tall ? theme.vs(16 * 1.4) : undefined,
    textAlignVertical: "top",
  }),
}));
