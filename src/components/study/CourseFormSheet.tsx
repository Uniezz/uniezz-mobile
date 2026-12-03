import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { getDocumentAsync } from "expo-document-picker";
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
  UIPressable,
  Icon,
  UIButton,
  UIChip,
  UIFilterRow,
  UIFormSheet,
  UIInput,
  UISpinner,
  UIText,
  UIUniversityLogo,
  UIAlert,
} from "@/ui";
import {
  canUploadCourseMaterial,
  FILE_TYPES,
  toCourseValues,
  captureAction,
  apiErrorKey,
  takePhoto,
} from "@/utils";
import { RatingInput } from "./RatingInput";

// any photo format: the upload converts it to JPEG
const MATERIAL_TYPES = ["image/*", "application/pdf"];
const MAX_MATERIALS = 10;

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
  const { t, i18n } = useTranslation();
  const posthog = usePostHog();
  const { dismiss } = useBottomSheetModal();
  const { data: profile } = useMyProfile();
  const { data: universities = [] } = useUniversities();
  const universityId = profile?.universityId ?? "";
  const university = universities.find(({ id }) => id === universityId);
  const universityName = university?.name ?? universityId;
  const faculties = university?.faculties ?? [];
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
                  // the API wants 3 to 150 characters
                  title: name.length < 3 ? `${name} file` : name.slice(0, 150),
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
          render={({ field, fieldState }) => {
            const handlePickPress = async () => {
              const result = await getDocumentAsync({
                type: MATERIAL_TYPES,
                multiple: true,
                copyToCacheDirectory: true,
              });
              if (result.canceled) return;
              const picked = result.assets.map(
                ({ uri, name, mimeType, size }) => ({
                  uri,
                  name,
                  mimeType,
                  fileSize: size,
                }),
              );
              field.onChange(
                [...field.value, ...picked].slice(0, MAX_MATERIALS),
              );
            };
            // a photo of notes or a board, named by when it was taken
            const handleCameraPress = async () => {
              const photo = await takePhoto();
              if (!photo) return;
              const name = `${t("study.notesPhoto")} ${new Intl.DateTimeFormat(
                i18n.resolvedLanguage,
                { dateStyle: "short", timeStyle: "short" },
              ).format(new Date())}`;
              field.onChange(
                [...field.value, { ...photo, name }].slice(0, MAX_MATERIALS),
              );
            };
            return (
              <View style={styles.group}>
                <UIText size="xs" weight="semibold" color="secondary">
                  {t("study.materials")}
                </UIText>
                {field.value.map((file) => {
                  const handleRemovePress = () =>
                    field.onChange(
                      field.value.filter((item) => item.uri !== file.uri),
                    );
                  return (
                    <View key={file.uri} style={styles.file}>
                      <UIText numberOfLines={1} style={styles.fileName}>
                        {file.name}
                      </UIText>
                      {isUploading ? (
                        <UISpinner />
                      ) : (
                        <UIPressable
                          accessibilityRole="button"
                          accessibilityLabel={t("study.removeMaterial")}
                          hitSlop={12}
                          onPress={handleRemovePress}
                        >
                          <Icon name="x" size={18} />
                        </UIPressable>
                      )}
                    </View>
                  );
                })}
                {field.value.length < MAX_MATERIALS ? (
                  <View style={styles.pickRow}>
                    <UIButton
                      type="secondary"
                      disabled={isSaving}
                      onPress={handlePickPress}
                      style={styles.pick}
                    >
                      <Icon name="upload" size={18} />
                      <UIText weight="semibold">
                        {t("study.chooseFiles")}
                      </UIText>
                    </UIButton>
                    <UIButton
                      type="secondary"
                      disabled={isSaving}
                      accessibilityLabel={t("app.takePhoto")}
                      onPress={handleCameraPress}
                      style={styles.camera}
                    >
                      <Icon name="camera" size={18} />
                    </UIButton>
                  </View>
                ) : null}
                <UIText
                  size="xs"
                  color={fieldState.error ? "error" : "secondary"}
                >
                  {t("study.materialsHint")}
                </UIText>
              </View>
            );
          }}
        />
      )}
      {course ? null : (
        <Controller
          control={control}
          name="materialType"
          render={({ field }) => (
            <UIFilterRow label={t("study.materialType")}>
              {Object.entries(FILE_TYPES).map(([type, label]) => (
                <UIChip
                  key={type}
                  label={t(label)}
                  selected={field.value === type}
                  onPress={() => field.onChange(type)}
                />
              ))}
            </UIFilterRow>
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
            maxLength={150}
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
            maxLength={5000}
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
            render={({ field, fieldState }) => (
              <View style={styles.group}>
                <UIFilterRow label={t("study.faculty")}>
                  {faculties.map(({ id, name }) => {
                    const handleFacultyPress = () => field.onChange(id);
                    return (
                      <UIChip
                        key={id}
                        label={name}
                        selected={field.value === id}
                        onPress={handleFacultyPress}
                      />
                    );
                  })}
                </UIFilterRow>
                {fieldState.error?.message ? (
                  <UIText size="sm" color="error">
                    {t(fieldState.error.message)}
                  </UIText>
                ) : null}
              </View>
            )}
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
  file: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
    paddingHorizontal: theme.s(14),
    borderRadius: theme.vs(14),
    backgroundColor: theme.colors.white5,
  },
  fileName: {
    flex: 1,
  },
  university: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  // the file picker takes the room left by the camera button beside it
  pickRow: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  // UIButton is full width by default; here the file picker takes what the camera button leaves
  pick: {
    flex: 1,
    width: "auto",
    flexDirection: "row",
    gap: theme.s(8),
  },
  // a square as tall as the default button (47pt)
  camera: {
    width: theme.vs(47),
  },
  description: { height: theme.vs(150) },
  descriptionInput: { alignSelf: "stretch" },
}));
