import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ref } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { CourseFilesValues } from "@/@types";
import { useAddCourseFile, useUploadImages } from "@/hooks";
import { courseFilesSchema } from "@/schemas";
import { UIChip, UIFilterRow, UIFormSheet } from "@/ui";
import { apiErrorKey, FILE_TYPES, materialTitle } from "@/utils";
import { CourseMaterialsPicker } from "./CourseMaterialsPicker";

type CourseFilesSheetProps = {
  ref: Ref<BottomSheetModal>;
  courseId: string;
  /** the sheet closed, e.g. so the screen behind follows the keyboard again */
  onDismiss?: () => void;
};

// adds files to an existing course, as the course form does when creating one
export function CourseFilesSheet({
  ref,
  courseId,
  onDismiss,
}: CourseFilesSheetProps) {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { mutateAsync: upload, isPending: isUploading } =
    useUploadImages("exam");
  const { mutateAsync: attach, isPending: isAttaching } = useAddCourseFile();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<CourseFilesValues>({
    resolver: zodResolver(courseFilesSchema),
    defaultValues: { materials: [], materialType: "exam" },
  });

  const onSubmit = handleSubmit(async ({ materials, materialType }) => {
    // one toast follows the upload and ends as the result
    const progressId = toast.loading(t("study.uploadingMaterials"));
    try {
      const mediaIds = await upload(materials);
      await Promise.all(
        materials.map(({ name }, index) =>
          attach({
            id: courseId,
            body: {
              mediaId: mediaIds[index] ?? "",
              title: materialTitle(name),
              type: materialType,
            },
          }),
        ),
      );
      toast.success(t("study.filesAdded"), { id: progressId });
      reset();
      dismiss();
    } catch (error) {
      toast.error(t(apiErrorKey(error)), { id: progressId });
    }
  });
  const handleSubmitPress = () => onSubmit();
  // a closed sheet starts over next time
  const handleDismiss = () => {
    reset();
    onDismiss?.();
  };

  return (
    <UIFormSheet
      ref={ref}
      title={t("study.addFiles")}
      actionLabel={t("study.addFiles")}
      isActionDisabled={isSubmitting}
      isActionLoading={isSubmitting}
      onActionPress={handleSubmitPress}
      onDismiss={handleDismiss}
      isDirty={isDirty && !isSubmitting}
    >
      <Controller
        control={control}
        name="materials"
        render={({ field, fieldState }) => (
          <CourseMaterialsPicker
            value={field.value}
            onChange={field.onChange}
            isUploading={isUploading || isAttaching}
            disabled={isSubmitting}
            hasError={!!fieldState.error}
          />
        )}
      />
      <Controller
        control={control}
        name="materialType"
        render={({ field }) => (
          <View style={styles.typeRow}>
            <UIFilterRow label={t("study.materialType")}>
              {Object.entries(FILE_TYPES).map(([type, label]) => {
                const handleTypePress = () => field.onChange(type);
                return (
                  <UIChip
                    key={type}
                    label={t(label)}
                    selected={field.value === type}
                    onPress={handleTypePress}
                  />
                );
              })}
            </UIFilterRow>
          </View>
        )}
      />
    </UIFormSheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  // the chips sit apart from the button below
  typeRow: { paddingBottom: theme.vs(10) },
}));
