import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { usePostHog } from "posthog-react-native";
import type { Ref } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Course, CourseFormValues } from "@/@types";
import {
  useCreateCourse,
  useDeleteCourse,
  useUpdateCourse,
  useUploadImages,
  useMyProfile,
  useAddCourseFile,
  useFindSimilarCourses,
  useUniversities,
} from "@/hooks";
import { courseSchema } from "@/schemas";
import {
  UIChip,
  UIFilterRow,
  UIFormSheet,
  UIInput,
  UIText,
  UIUniversityLogo,
  UIAlert,
} from "@/ui";
import {
  canUploadCourseMaterial,
  FILE_TYPES,
  toCourseValues,
  materialTitle,
  ownFacultyFirst,
  ownFacultyId,
  captureAction,
  apiErrorKey,
} from "@/utils";
import { RowPicker } from "@/components/RowPicker";
import { CourseMaterialsPicker } from "./CourseMaterialsPicker";
import { RatingInput } from "./RatingInput";

type CourseFormSheetProps = {
  ref: Ref<BottomSheetModal>;
  /** edits this course; without it the sheet creates one */
  course?: Course;
  /** the sheet closed, e.g. so the screen behind follows the keyboard again */
  onDismiss?: () => void;
};

// creates or edits a course, as the web course form: materials, university and faculty only when creating
export const CourseFormSheet = ({
  ref,
  course,
  onDismiss,
}: CourseFormSheetProps) => {
  const { t } = useTranslation();
  const posthog = usePostHog();
  const { dismiss } = useBottomSheetModal();
  const { data: profile } = useMyProfile();
  const { data: universities = [] } = useUniversities();
  const universityId = profile?.universityId ?? "";
  const university = universities.find(({ id }) => id === universityId);
  const universityName = university?.name ?? universityId;
  const faculties = university?.faculties ?? [];
  // the student's own faculty leads the chips, already chosen
  const facultyChips = ownFacultyFirst(
    faculties,
    ownFacultyId(profile, faculties),
  );
  const facultyItems = facultyChips.map(({ name }) => ({ topText: name }));
  const facultyIndex = (id: string) =>
    facultyChips.findIndex((faculty) => faculty.id === id);
  const { mutateAsync: create, isPending: isCreating } = useCreateCourse();
  const findSimilarCourses = useFindSimilarCourses();
  const { mutateAsync: update, isPending: isUpdating } = useUpdateCourse();
  const { mutateAsync: upload, isPending: isUploading } =
    useUploadImages("exam");
  const { mutateAsync: attach, isPending: isAttaching } = useAddCourseFile();
  const { mutateAsync: deleteCourse, isPending: isDeleting } =
    useDeleteCourse();
  const isSaving =
    isCreating || isUpdating || isUploading || isAttaching || isDeleting;
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    values: toCourseValues(profile, course, faculties),
  });
  // the faculty's courses named like the new one come first; the student creates theirs only on purpose
  const confirmNewCourse = (similar: Course[]) =>
    new Promise<boolean>((resolve) =>
      UIAlert.show(
        t("study.similarCoursesTitle"),
        similar.map(({ name }) => name).join("\n"),
        [
          {
            text: t("postComposer.cancel"),
            style: "cancel",
            onPress: () => resolve(false),
          },
          { text: t("study.createAnyway"), onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      ),
    );

  const onSubmit = handleSubmit(
    async ({ materials, materialType, ...values }) => {
      // one toast follows the steps and ends as the result
      let progressId: string | number | undefined;
      try {
        if (course) {
          await update({
            id: course.id,
            body: {
              name: values.name,
              description: values.description,
              difficulty: values.difficulty,
            },
          });
          toast.success(t("study.courseSaved"));
          dismiss();
          return;
        }
        if (
          materials.length > 0 &&
          !canUploadCourseMaterial(profile, universityId)
        ) {
          toast.error(t("study.uploadEligibility"));
          return;
        }
        // asked before the materials upload, so a cancelled course uploads nothing
        const { items: similar } = await findSimilarCourses(
          values.facultyId,
          values.name,
        );
        if (similar?.length && !(await confirmNewCourse(similar))) return;
        if (materials.length > 0)
          progressId = toast.loading(t("study.uploadingMaterials"));
        const mediaIds = await upload(materials);
        progressId = toast.loading(t("study.creatingCourse"), {
          id: progressId,
        });
        const created = await create({
          ...values,
          confirmNew: Boolean(similar?.length),
        });
        try {
          await Promise.all(
            materials.map(({ name }, index) =>
              attach({
                id: created.id,
                body: {
                  mediaId: mediaIds[index] ?? "",
                  title: materialTitle(name),
                  type: materialType,
                },
              }),
            ),
          );
        } catch {
          toast.error(t("study.materialAttachFailed"), { id: progressId });
          reset();
          dismiss();
          return;
        }
        toast.success(t("study.courseCreated"), { id: progressId });
        reset();
        dismiss();
      } catch (error) {
        toast.error(t(apiErrorKey(error)), { id: progressId });
      }
    },
    () => captureAction(posthog, "course_form", "validation_failed"),
  );

  const handleSubmitPress = () => onSubmit();
  // a closed sheet starts over next time
  const handleDismiss = () => {
    reset();
    onDismiss?.();
  };

  // only the edit sheet deletes, and it lives on the course page, which closes with it
  const confirmDelete = async () => {
    if (!course) return;
    try {
      await deleteCourse(course.id);
      toast.success(t("study.courseDeleted"));
      dismiss();
      router.back();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  const handleDeletePress = () =>
    UIAlert.show(
      t("study.deleteCourseTitle"),
      t("study.deleteCourseDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        { text: t("app.remove"), style: "destructive", onPress: confirmDelete },
      ],
    );

  return (
    <UIFormSheet
      ref={ref}
      title={t(course ? "study.editCourse" : "study.addCourse")}
      actionLabel={t(course ? "apiState.save" : "study.create")}
      // isSubmitting also covers the similar-courses check, which is a query, not a mutation
      isActionDisabled={isSaving || isSubmitting}
      isActionLoading={isSubmitting || (isSaving && !isDeleting)}
      onActionPress={handleSubmitPress}
      destructiveLabel={course ? t("app.remove") : undefined}
      onDestructivePress={handleDeletePress}
      isDestructiveLoading={isDeleting}
      onDismiss={handleDismiss}
      isDirty={isDirty && !isSaving}
    >
      {course ? null : (
        <Controller
          control={control}
          name="materials"
          render={({ field, fieldState }) => (
            <CourseMaterialsPicker
              value={field.value}
              onChange={field.onChange}
              isUploading={isUploading}
              disabled={isSaving}
              hasError={!!fieldState.error}
            />
          )}
        />
      )}
      {course ? null : (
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
      )}
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("study.name")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={150}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("study.description")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={5000}
            multiline
            scrollEnabled
            inputContainerStyle={styles.description}
            style={styles.descriptionInput}
          />
        )}
      />
      <Controller
        control={control}
        name="difficulty"
        render={({ field, fieldState }) => (
          <View style={styles.group}>
            <UIText size="xs" weight="semibold" color="secondary">
              {t("study.difficulty")}
            </UIText>
            <RatingInput
              icon="flame-filled"
              value={field.value}
              onChange={field.onChange}
            />
            {fieldState.error?.message ? (
              <UIText size="sm" color="error">
                {t(fieldState.error.message)}
              </UIText>
            ) : null}
          </View>
        )}
      />
      {course ? null : (
        <>
          <View style={styles.group}>
            <UIText size="xs" weight="semibold" color="secondary">
              {t("app.university")}
            </UIText>
            <View style={styles.university}>
              <UIUniversityLogo id={universityId} size="xs" />
              <UIText style={styles.fileName}>{universityName}</UIText>
            </View>
          </View>
          <Controller
            control={control}
            name="facultyId"
            render={({ field, fieldState }) => {
              const handleFacultyPress = (index: number) =>
                field.onChange(facultyChips[index]?.id ?? "");
              return (
                <View style={styles.group}>
                  <UIText size="xs" weight="semibold" color="secondary">
                    {t("study.faculty")}
                  </UIText>
                  {/* a list, as the study filters: long faculty names stay readable */}
                  <RowPicker
                    items={facultyItems}
                    selectedItem={facultyIndex(field.value)}
                    onItemPress={handleFacultyPress}
                    appearance="inset"
                  />
                  {fieldState.error?.message ? (
                    <UIText size="sm" color="error">
                      {t(fieldState.error.message)}
                    </UIText>
                  ) : null}
                </View>
              );
            }}
          />
        </>
      )}
    </UIFormSheet>
  );
};

const styles = StyleSheet.create((theme) => ({
  group: {
    gap: theme.vs(8),
  },
  // the chips sit apart from the field below
  typeRow: { paddingBottom: theme.vs(10) },
  fileName: {
    flex: 1,
  },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  description: { height: theme.vs(150) },
  descriptionInput: { alignSelf: "stretch" },
}));
