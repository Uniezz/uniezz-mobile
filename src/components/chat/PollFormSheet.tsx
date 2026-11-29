import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ref } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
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
};

// a new poll from the composer's + menu: a question, 2 to 10 options, and whether students may pick
// several and stay anonymous; it is sent as its own message
export const PollFormSheet = ({ ref, conversationId }: PollFormSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { mutateAsync: sendContent, isPending } = useSendChatContent();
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

  const handleSendPress = handleSubmit(async (poll) => {
    try {
      await sendContent({ conversationId, content: { poll } });
      reset();
      dismiss();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  });
  const handleAddOptionPress = () => append({ text: "" });
  // a closed sheet starts over next time
  const handleDismiss = () => reset();

  return (
    <UIFormSheet
      ref={ref}
      title={t("chat.newPoll")}
      actionLabel={t("app.send")}
      isActionDisabled={isPending}
      onActionPress={handleSendPress}
      onDismiss={handleDismiss}
      isDirty={isDirty && !isPending}
    >
      <Controller
        control={control}
        name="question"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("chat.pollQuestion")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxLength={300}
          />
        )}
      />
      <View style={styles.group}>
        <UIText size="xs" weight="semibold" color="secondary">
          {t("chat.pollOptions")}
        </UIText>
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
                      placeholder={t("chat.pollOption", { number: index + 1 })}
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      errorText={
                        fieldState.error?.message && t(fieldState.error.message)
                      }
                      maxLength={100}
                    />
                  )}
                />
              </View>
              {fields.length > 2 ? (
                <UIIconButton
                  accessibilityRole="button"
                  accessibilityLabel={t("chat.removePollOption")}
                  onPress={handleRemovePress}
                >
                  <Icon name="x" size={18} />
                </UIIconButton>
              ) : null}
            </View>
          );
        })}
        {fields.length < MAX_POLL_OPTIONS ? (
          <UIButton type="secondary" onPress={handleAddOptionPress}>
            <Icon name="plus" size={18} />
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
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  optionInput: {
    flex: 1,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.s(12),
  },
}));
