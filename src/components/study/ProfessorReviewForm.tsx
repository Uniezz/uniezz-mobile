import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { CommentFormValues } from "@/@types";
import { useStudentGate, useReviewProfessor } from "@/hooks";
import { commentSchema } from "@/schemas";
import { Icon, UIIconButton, UIInput, UIPressable, UIText } from "@/ui";
import { apiErrorKey } from "@/utils";

type ProfessorReviewFormProps = {
  professorId: string;
  /** your saved review's text; the field starts from it, and Remove shows */
  myReviewContent?: string;
  onDeletePress: () => void;
  /** the review's Remove is on the way: it spins */
  isDeleting?: boolean;
};

// your review of a professor, pinned under the professor page's reviews: a growing field holding your
// saved review to change, with Save and Remove as icons beside the label. The label folds the field away,
// so the reviews above get the screen; what was typed stays
export const ProfessorReviewForm = ({
  professorId,
  myReviewContent,
  onDeletePress,
  isDeleting = false,
}: ProfessorReviewFormProps) => {
  const { t } = useTranslation();
  const studentGate = useStudentGate();
  const hasMyReview = myReviewContent !== undefined;
  const [isOpen, setIsOpen] = useState(true);
  const handleTogglePress = () => setIsOpen((open) => !open);
  const { mutateAsync: review, isPending: isSaving } =
    useReviewProfessor(professorId);
  const {
    control,
    handleSubmit,
    formState: { isValid, isDirty },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: myReviewContent ?? "" },
    mode: "onChange",
  });
  // your review saves only once changed
  const isSubmitDisabled = isSaving || !isValid || (hasMyReview && !isDirty);

  // one toast: it shows the saving, then turns into the outcome
  const handleSubmitPress = handleSubmit(async ({ content }) => {
    // a guest writes freely; sending asks them to sign in
    if (studentGate("guest.reasonReview")) return;
    const toastId = toast.loading(t("study.publishingReview"));
    try {
      await review(content);
      // the page remounts the form with the saved text
      toast.success(t("study.reviewSaved"), { id: toastId });
    } catch (error) {
      toast.error(t(apiErrorKey(error)), { id: toastId });
    }
  });

  return (
    <View style={styles.form}>
      <View style={styles.line}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("study.yourReview")}
          accessibilityState={{ expanded: isOpen }}
          onPress={handleTogglePress}
          style={styles.toggle}
        >
          <UIText size="sm" weight="semibold">
            {t("study.yourReview")}
          </UIText>
          <Icon name={isOpen ? "chevron-down" : "chevron-up"} size={18} />
        </UIPressable>
        {isOpen ? (
          <UIIconButton
            size="sm"
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t(
              hasMyReview ? "study.saveReview" : "app.submit",
            )}
            loading={isSaving}
            disabled={isSubmitDisabled}
            onPress={handleSubmitPress}
          >
            <Icon name="check" size={20} />
          </UIIconButton>
        ) : null}
        {hasMyReview ? (
          <UIIconButton
            size="sm"
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("app.remove")}
            loading={isDeleting}
            disabled={isSaving}
            onPress={onDeletePress}
          >
            <Icon
              name="trash"
              size={18}
              uniProps={(theme) => ({ color: theme.colors.red })}
            />
          </UIIconButton>
        ) : null}
      </View>
      {isOpen ? (
        <Controller
          control={control}
          name="content"
          render={({ field: { value, onChange, onBlur } }) => (
            <View style={styles.field}>
              <UIInput
                multiline
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                editable={!isSaving}
                maxLength={1000}
                style={styles.input}
              />
              <View style={styles.line}>
                <UIText size="xs" color="secondary" style={styles.grow}>
                  {t("study.reviewHint")}
                </UIText>
                <UIText size="xs" color="secondary">
                  {value.length} / 1000
                </UIText>
              </View>
            </View>
          )}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  form: {
    gap: theme.vs(10),
  },
  field: {
    gap: theme.vs(6),
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  grow: { flex: 1 },
  // the label and its chevron, the row's free width
  toggle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  // grows with the text, then scrolls inside, as the comment composer
  input: {
    minHeight: theme.vs(48),
    maxHeight: theme.vs(120),
  },
}));
