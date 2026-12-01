import { usePostHog } from "posthog-react-native";
import { captureAction, apiErrorKey } from "@/utils";
import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ref } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { FaqProposalFormValues } from "@/@types";
import { useCreateFaqProposal } from "@/hooks";
import { faqProposalSchema } from "@/schemas";
import { UIFormSheet, UIInput, UIText } from "@/ui";

type FaqProposalSheetProps = {
  ref: Ref<BottomSheetModal>;
};

export const FaqProposalSheet = ({ ref }: FaqProposalSheetProps) => {
  const { t } = useTranslation();
  const { mutateAsync: propose, isPending } = useCreateFaqProposal();
  const { dismiss } = useBottomSheetModal();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isValid },
  } = useForm<FaqProposalFormValues>({
    resolver: zodResolver(faqProposalSchema),
    // validated as the student types, so Send stays off until both fields pass
    mode: "onChange",
    defaultValues: { question: "", answer: "" },
  });

  const posthog = usePostHog();
  const onSubmit = handleSubmit(
    async (values) => {
      try {
        await propose(values);
        toast.success(t("faq.proposalSent"));
        reset();
        dismiss();
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    },
    () => captureAction(posthog, "faq_proposal_form", "validation_failed"),
  );

  const handleSubmitPress = () => onSubmit();
  // a closed sheet starts over next time
  const handleDismiss = () => reset();

  return (
    <UIFormSheet
      ref={ref}
      title={t("faq.propose")}
      actionLabel={t("faq.proposalSubmit")}
      isActionDisabled={isPending || !isValid}
      isActionLoading={isPending}
      onActionPress={handleSubmitPress}
      onDismiss={handleDismiss}
      isDirty={isDirty && !isPending}
    >
      <UIText size="sm" color="secondary">
        {t("faq.proposalDescription")}
      </UIText>
      <Controller
        control={control}
        name="question"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("faq.question")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxLength={200}
            multiline
            scrollEnabled
            inputContainerStyle={styles.question}
            style={styles.input}
          />
        )}
      />
      <Controller
        control={control}
        name="answer"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("faq.answer")}
            placeholder={t("faq.answerPlaceholder")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxLength={2000}
            multiline
            scrollEnabled
            inputContainerStyle={styles.answer}
            style={styles.input}
          />
        )}
      />
    </UIFormSheet>
  );
};

// fixed heights, as the connections intent field: long text scrolls inside instead of growing the sheet
const styles = StyleSheet.create((theme) => ({
  question: { height: theme.vs(96) },
  answer: { height: theme.vs(150) },
  input: { alignSelf: "stretch" },
}));
