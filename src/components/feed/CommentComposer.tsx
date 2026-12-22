import { Control, Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Platform, TextInput, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import type { CommentFormValues } from "@/@types";
import { UICharCounter, UIPressable, Icon, UISpinner, UIText } from "@/ui";
import { NATIVE_MAX_LENGTH_FACTOR } from "@/utils";

const ThemedTextInput = withUnistyles(TextInput, (theme) => ({
  placeholderTextColor: theme.colors.white60,
}));

type CommentComposerProps = {
  /** the post screen owns the form, so it can clear the draft when the post changes */
  control: Control<CommentFormValues>;
  isSendDisabled: boolean;
  /** a spinner on the send button while the message goes out */
  isSending?: boolean;
  onSendPress: () => void;
  /** above the field while replying to or editing a comment; leave out for a new comment */
  label?: string;
  onCancel?: () => void;
  /** the comment being edited, whose text the field takes from code */
  editingId?: string;
};

// the comment field under a post; also replies to or edits a picked comment
export const CommentComposer = ({
  control,
  isSendDisabled,
  isSending,
  onSendPress,
  label,
  onCancel,
  editingId,
}: CommentComposerProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      {label ? (
        <View style={styles.replying}>
          <UIText
            size="sm"
            color="secondary"
            numberOfLines={1}
            style={styles.grow}
          >
            {label}
          </UIText>
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={t("postComposer.cancel")}
            onPress={onCancel}
            hitSlop={8}
          >
            <Icon
              name="x"
              size={18}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
          </UIPressable>
        </View>
      ) : null}
      <View style={styles.row}>
        <Controller
          control={control}
          name="content"
          render={({ field }) => (
            <View style={styles.field}>
              {/* iOS keeps a multiline field's height when its text is set from code: a new field per edited
                  comment fits the text, and focuses itself as the old one goes */}
              <ThemedTextInput
                key={editingId ?? "new"}
                autoFocus={Boolean(editingId)}
                allowFontScaling={false}
                ref={field.ref}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                placeholder={t("app.addComment")}
                autoCorrect={false}
                maxLength={1000 * NATIVE_MAX_LENGTH_FACTOR}
                multiline
                style={styles.input(!field.value)}
              />
              {/* a composer shows the count only near the limit, not on every comment */}
              <View style={styles.counter}>
                <UICharCounter value={field.value} max={1000} isQuiet />
              </View>
            </View>
          )}
        />
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("app.send")}
          disabled={isSendDisabled}
          onPress={onSendPress}
          style={styles.send(isSendDisabled)}
        >
          {isSending ? (
            <UISpinner tone="dark" />
          ) : (
            <Icon
              name="arrow-up"
              size={20}
              uniProps={(theme) => ({ color: theme.colors.ink })}
            />
          )}
        </UIPressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.vs(8),
  },
  replying: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
    paddingHorizontal: theme.s(4),
  },
  grow: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: theme.s(8),
  },
  // grows from one line; padding centres that first line in the 48pt pill
  // the pill centres the input, so its first line sits in the middle whether it holds text or a taller emoji line
  field: {
    flex: 1,
    minHeight: theme.vs(48),
    maxHeight: theme.vs(120),
    justifyContent: "center",
    borderRadius: theme.vs(24),
    borderWidth: 1,
    borderColor: theme.colors.white14,
    backgroundColor: theme.colors.white5,
    paddingHorizontal: theme.s(16),
  },
  // over the pill's bottom right corner: an empty wrapper below the input made the pill taller than the send button
  counter: {
    position: "absolute",
    right: theme.s(16),
    bottom: theme.vs(2),
  },
  // a fixed line height fits an emoji line, so adding or removing emoji doesn't change the height. A multiline
  // TextInput cleared from code (after a send) keeps its old height on iOS, so an empty one there is capped at
  // exactly one line, as in the chat composer
  input: (isEmpty: boolean) => ({
    maxHeight:
      isEmpty && Platform.OS === "ios"
        ? theme.vs(22) + theme.vs(12) * 2
        : theme.vs(118),
    lineHeight: theme.vs(22),
    paddingTop: theme.vs(12),
    paddingBottom: theme.vs(12),
    color: theme.colors.white,
    fontFamily: theme.fonts.Geist,
    fontSize: theme.vs(16),
  }),
  send: (isDisabled: boolean) => ({
    width: theme.vs(48),
    height: theme.vs(48),
    borderRadius: theme.vs(24),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: isDisabled
      ? theme.colors.whiteDisabled
      : theme.colors.white,
  }),
}));
