import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ref } from "react";
import { Controller, useForm } from "react-hook-form";
import { Keyboard } from "react-native";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { EventFormValues } from "@/@types";
import { PostEventField } from "@/components/feed";
import { useSendChatContent } from "@/hooks";
import { eventSchema } from "@/schemas";
import { UIFormSheet, UIInput } from "@/ui";
import { eventFormDefaults, apiErrorKey } from "@/utils";

type EventFormSheetProps = {
  ref: Ref<BottomSheetModal>;
  conversationId: string;
  /** the sheet closed, so the chat composer follows the keyboard again */
  onDismiss?: () => void;
};

// a new event from a group's + menu: a title, when it starts and where; members answer going, maybe or
// no on the card it becomes
export const EventFormSheet = ({
  ref,
  conversationId,
  onDismiss,
}: EventFormSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { sendContent } = useSendChatContent();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: eventFormDefaults(),
  });

  // the event shows in the thread at once, so the sheet closes without waiting; a failed send says so
  const handleSendPress = handleSubmit(({ title, startsAt, place }) => {
    if (!startsAt) return;
    sendContent(
      {
        conversationId,
        content: {
          event: {
            title,
            startsAt: startsAt.toISOString(),
            place: place || undefined,
          },
        },
      },
      { onError: (error) => toast.error(t(apiErrorKey(error))) },
    );
    reset(eventFormDefaults());
    // else Android hands the keyboard to the message field under a thread that does not lift
    Keyboard.dismiss();
    dismiss();
  });
  // a closed sheet starts over next time, with a start that is still in the future
  const handleDismiss = () => {
    reset(eventFormDefaults());
    onDismiss?.();
  };

  return (
    <UIFormSheet
      ref={ref}
      title={t("chat.newEvent")}
      actionLabel={t("app.send")}
      isActionDisabled={false}
      onActionPress={handleSendPress}
      onDismiss={handleDismiss}
      isDirty={isDirty}
    >
      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("chat.eventTitle")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={100}
          />
        )}
      />
      <Controller
        control={control}
        name="startsAt"
        render={({ field, fieldState }) => (
          <PostEventField
            appearance="input"
            value={field.value}
            onChange={field.onChange}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="place"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("chat.eventPlace")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={100}
          />
        )}
      />
    </UIFormSheet>
  );
};
