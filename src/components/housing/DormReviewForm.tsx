import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { DormReview, DormReviewFormValues } from "@/@types";
import { RatingInput } from "@/components/study";
import { useStudentGate, useReviewDorm } from "@/hooks";
import { dormReviewSchema } from "@/schemas";
import { Icon, UIIconButton, UIInput, UIPressable, UIText } from "@/ui";
import { apiErrorKey } from "@/utils";

type DormReviewFormProps = {
  dormId: string;
  /** your saved review; the stars and the field start from it, and Remove shows */
  myReview?: DormReview;
  onDeletePress: () => void;
  /** the review's Remove is on the way: it spins */
  isDeleting?: boolean;
};

// your review of a dorm, pinned under its page like a professor review: the stars and a growing field,
// with Save and Remove as icons beside the label; your saved review fills them to change. The label folds
// the rest away, so the reviews above get the screen; what was typed stays
export const DormReviewForm = ({
  dormId,
  myReview,
  onDeletePress,
  isDeleting = false,
}: DormReviewFormProps) => {
  const { t } = useTranslation();
  const studentGate = useStudentGate();
  const { review, isPending: isSaving } = useReviewDorm(dormId);
  const [isOpen, setIsOpen] = useState(true);
  const handleTogglePress = () => setIsOpen((open) => !open);
  const {
    control,
    handleSubmit,
    formState: { isValid, isDirty },
  } = useForm<DormReviewFormValues>({
    resolver: zodResolver(dormReviewSchema),
    defaultValues: {
      rating: myReview?.rating ?? 0,
      content: myReview?.content ?? "",
    },
    mode: "onChange",
  });
  // your review saves only once changed
  const isSubmitDisabled = isSaving || !isValid || (myReview && !isDirty);

  // one toast: it shows the saving, then turns into the outcome
  const handleSubmitPress = handleSubmit(async (values) => {
    // a guest writes freely; sending asks them to sign in
    if (studentGate("guest.reasonReview")) return;
    const toastId = toast.loading(t("study.publishingReview"));
    try {
      await review(values);
      // the page remounts the form with the saved review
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
            accessibilityLabel={t(myReview ? "study.saveReview" : "app.submit")}
            loading={isSaving}
            disabled={isSubmitDisabled}
            onPress={handleSubmitPress}
          >
            <Icon name="check" size={20} />
          </UIIconButton>
        ) : null}
        {myReview ? (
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
        <>
          <Controller
            control={control}
            name="rating"
            render={({ field: { value, onChange } }) => (
              <RatingInput
                value={value}
                onChange={onChange}
                disabled={isSaving}
              />
            )}
          />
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
                  placeholder={t("housing.reviewPlaceholder")}
                  style={styles.input}
                />
                <UIText size="xs" color="secondary" style={styles.count}>
                  {value.length} / 1000
                </UIText>
              </View>
            )}
          />
        </>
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
  count: { alignSelf: "flex-end" },
}));
