import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ref } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Keyboard, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { PollFormValues } from "@/@types";
import { useSendChatContent } from "@/hooks";
import { pollSchema } from "@/schemas";
import {
  Icon,
  UIButton,
  UIFormSheet,
  UIIconButton,
  UIInput,
  UISwitch,
  UIText,
} from "@/ui";
import { MAX_POLL_OPTIONS, POLL_DEFAULT_VALUES, apiErrorKey } from "@/utils";

type PollFormSheetProps = {
  ref: Ref<BottomSheetModal>;
  conversationId: string;
  /** the sheet closed, so the chat composer follows the keyboard again */
  onDismiss?: () => void;
};

// a new poll from the composer's + menu: a question, 2 to 10 options, and whether students may pick
// several and stay anonymous; it is sent as its own message
export const PollFormSheet = ({
  ref,
  conversationId,
  onDismiss,
}: PollFormSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { sendContent } = useSendChatContent();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<PollFormValues>({
    resolver: zodResolver(pollSchema),
    defaultValues: POLL_DEFAULT_VALUES,
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "options",
  });

  // the poll shows in the thread at once, so the sheet closes without waiting; a failed send says so
  const handleSendPress = handleSubmit((poll) => {
    sendContent(
      { conversationId, content: { poll } },
      { onError: (error) => toast.error(t(apiErrorKey(error))) },
    );
    reset();
    // else Android hands the keyboard to the message field under a thread that does not lift
    Keyboard.dismiss();
    dismiss();
  });
  const handleAddOptionPress = () => append({ text: "" });
  // a closed sheet starts over next time
  const handleDismiss = () => {
    reset();
    onDismiss?.();
  };

  return (
    <UIFormSheet
      ref={ref}
      title={t("chat.newPoll")}
      actionLabel={t("app.send")}
      isActionDisabled={false}
      onActionPress={handleSendPress}
      onDismiss={handleDismiss}
      isDirty={isDirty}
    >
      <Controller
        control={control}
        name="question"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            // a long question grows the field instead of hiding behind an ellipsis
            multiline
            captionText={t("chat.pollQuestion")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={300}
          />
        )}
      />
      <View style={styles.group}>
        {fields.map((option, index) => {
          const handleRemovePress = () => remove(index);
          return (
            <View key={option.id} style={styles.option}>
              <View style={styles.optionInput}>
                <Controller
                  control={control}
                  name={`options.${index}.text`}
                  render={({ field, fieldState }) => (
                    <UIInput
                      isInSheet
                      multiline
                      // a caption like the question's: UIInput keeps its caption row even when empty
                      captionText={t("chat.pollOption", { number: index + 1 })}
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      errorText={
                        fieldState.error?.message && t(fieldState.error.message)
                      }
                      maxChars={100}
                    />
                  )}
                />
              </View>
              {fields.length > 2 ? (
                <UIIconButton
                  accessibilityRole="button"
                  accessibilityLabel={t("chat.removePollOption")}
                  onPress={handleRemovePress}
                  style={styles.removeOption}
                >
                  <Icon name="x" size={20} />
                </UIIconButton>
              ) : null}
            </View>
          );
        })}
        {fields.length < MAX_POLL_OPTIONS ? (
          <UIButton
            type="secondary"
            onPress={handleAddOptionPress}
            style={styles.addOption}
          >
            <Icon name="plus" size={20} />
            <UIText weight="semibold">{t("chat.addPollOption")}</UIText>
          </UIButton>
        ) : null}
      </View>
      {(
        [
          ["multipleChoice", "chat.pollMultipleChoice"],
          ["anonymous", "chat.pollAnonymous"],
        ] as const
      ).map(([name, label]) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field }) => (
            <View style={styles.switchRow}>
              <UIText weight="semibold">{t(label)}</UIText>
              <UISwitch value={field.value} onValueChange={field.onChange} />
            </View>
          )}
        />
      ))}
    </UIFormSheet>
  );
};

const styles = StyleSheet.create((theme) => ({
  group: {
    gap: theme.vs(8),
  },
  // the remove button lines up with the field, under its caption
  option: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: theme.s(8),
  },
  optionInput: {
    flex: 1,
  },
  // centred on the 48pt field it sits beside: the 40pt button is bottom-aligned, so it rises by half
  // the difference
  removeOption: {
    marginBottom: theme.vs(4),
  },
  // the plus beside its label, as the course form's file button
  addOption: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.s(12),
  },
}));
