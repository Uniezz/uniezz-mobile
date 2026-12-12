import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import {
  TextInput,
  TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { UIText } from "./UIText";
import { UIGlass } from "./UIGlass";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { s, vs } from "@/theme/scale";
import { ReactNode } from "react";
import { NATIVE_MAX_LENGTH_FACTOR } from "@/utils";
import { UICharCounter } from "./UICharCounter";

const ThemedTextInput = withUnistyles(TextInput, (theme) => ({
  placeholderTextColor: theme.colors.white40,
}));
const ThemedSheetTextInput = withUnistyles(BottomSheetTextInput, (theme) => ({
  placeholderTextColor: theme.colors.white40,
}));

type UIInputProps = {
  captionText?: string;
  leftIcon?: ReactNode;
  errorText?: string;
  /** inside a bottom sheet: uses its input so the sheet moves above the keyboard */
  isInSheet?: boolean;
  inputContainerStyle?: StyleProp<ViewStyle>;
  /** the text's limit as the server counts it: shows UICharCounter inside the field. A plain maxLength stays a hard
   * native cut, for searches and codes */
  maxChars?: number;
} & TextInputProps;

export const UIInput = ({
  captionText,
  leftIcon,
  errorText,
  isInSheet,
  inputContainerStyle,
  maxChars,
  editable = true,
  style,
  ...props
}: UIInputProps) => {
  const isError = Boolean(errorText);
  const Input = isInSheet ? ThemedSheetTextInput : ThemedTextInput;
  return (
    <View style={styles.container}>
      {/* only with a caption or an error: an empty one still took a line and the gap above the field. The error sits
      beside the caption, so it never pushes the fields below */}
      {captionText || (isError && editable) ? (
        <View style={styles.header}>
          {captionText ? (
            <UIText size="xs" weight="semibold" color="secondary">
              {captionText}
            </UIText>
          ) : null}
          {isError && editable ? (
            <UIText
              size="xs"
              weight="semibold"
              color="error"
              style={styles.errorText}
            >
              {errorText}
            </UIText>
          ) : null}
        </View>
      ) : null}

      <UIGlass
        style={[
          styles.inputContainer({
            isError,
            editable,
            isMultiline: props.multiline,
          }),
          inputContainerStyle,
        ]}
      >
        {leftIcon}
        <Input
          allowFontScaling={false}
          {...props}
          maxLength={
            maxChars ? maxChars * NATIVE_MAX_LENGTH_FACTOR : props.maxLength
          }
          hitSlop={{ top: vs(12), bottom: vs(12), left: s(12), right: s(12) }}
          style={[styles.input(props.multiline), style]}
          autoCorrect={false}
          autoCapitalize="none"
          editable={editable}
        />
        {maxChars ? (
          <View style={styles.counter}>
            <UICharCounter
              value={props.value ?? ""}
              max={maxChars}
              isError={isError}
            />
          </View>
        ) : null}
      </UIGlass>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "column",
    gap: theme.vs(6),
    width: "100%",
  },
  inputContainer: ({
    isError,
    editable,
    isMultiline,
  }: {
    isError?: boolean;
    editable?: boolean;
    isMultiline?: boolean;
  }) => ({
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: theme.vs(12),
    // multiline starts at one line and grows with the text
    ...(isMultiline ? { minHeight: theme.vs(48) } : { height: theme.vs(48) }),
    alignItems: "center",
    paddingLeft: theme.s(14),
    paddingRight: theme.s(8),
    borderColor: isError && editable ? theme.colors.red : theme.colors.white12,
    gap: theme.s(10),
    backgroundColor: theme.colors.white3,
    opacity: editable ? 1 : 0.5,
  }),
  input: (isMultiline?: boolean) => ({
    fontFamily: theme.fonts.Geist,
    fontSize: theme.vs(15),
    color: theme.colors.white,
    flex: 1,
    ...(isMultiline
      ? {
          lineHeight: theme.vs(21),
          paddingTop: theme.vs(12),
          paddingBottom: theme.vs(12),
          textAlignVertical: "top",
        }
      : {
          height: theme.vs(46),
          textAlignVertical: "center",
        }),
  }),
  // at the field's bottom right, level with a single line's text
  counter: {
    alignSelf: "flex-end",
    paddingBottom: theme.vs(15),
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.s(8),
  },
  errorText: {
    flexShrink: 1,
    marginLeft: "auto",
    textAlign: "right",
  },
}));
