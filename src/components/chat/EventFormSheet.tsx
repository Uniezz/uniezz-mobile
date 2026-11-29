import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ref } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { EventFormValues } from "@/@types";
import { PostEventField } from "@/components/feed";
import { useSendChatContent } from "@/hooks";
import { eventSchema } from "@/schemas";
import { UIFormSheet, UIInput } from "@/ui";
import { EVENT_DEFAULT_VALUES, apiErrorKey } from "@/utils";

type EventFormSheetProps = {
  ref: Ref<BottomSheetModal>;
  conversationId: string;
};

// a new event from a group's + menu: a title, when it starts and where; members answer going, maybe or
// no on the card it becomes
export const EventFormSheet = ({
  ref,
  conversationId,
}: EventFormSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { mutateAsync: sendContent, isPending } = useSendChatContent();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: EVENT_DEFAULT_VALUES,
  });

  const handleSendPress = handleSubmit(async ({ title, startsAt, place }) => {
    if (!startsAt) return;
    try {
      await sendContent({
        conversationId,
        content: {
          event: {
            title,
            startsAt: startsAt.toISOString(),
            place: place || undefined,
          },
        },
      });
      reset();
      dismiss();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  });
  // a closed sheet starts over next time
  const handleDismiss = () => reset();

  return (
    <UIFormSheet
      ref={ref}
      title={t("chat.newEvent")}
      actionLabel={t("app.send")}
      isActionDisabled={isPending}
      onActionPress={handleSendPress}
      onDismiss={handleDismiss}
      isDirty={isDirty && !isPending}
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
            maxLength={100}
          />
        )}
      />
      <Controller
        control={control}
        name="startsAt"
        render={({ field, fieldState }) => (
          <PostEventField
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
            maxLength={100}
          />
        )}
      />
    </UIFormSheet>
  );
};
