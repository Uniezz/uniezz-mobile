import { zodResolver } from "@hookform/resolvers/zod";
import { usePostHog } from "posthog-react-native";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ProfileDetailsFormValues, Profile } from "@/@types";
import { useUpdateMyProfile } from "@/hooks";
import { profileDetailsSchema } from "@/schemas";
import { UIChip, UIInput, UISheetFooter, UIText } from "@/ui";
import { GenderIcon } from "./GenderIcon";
import { UsernameField } from "./UsernameField";
import {
  GENDER_LABELS,
  GENDERS,
  PROFILE_UPDATE_CODES,
  splitInterests,
  toDetailsValues,
  captureAction,
  apiErrorKey,
} from "@/utils";

type PersonalDetailsPageProps = {
  profile: Profile;
  onSaved: () => void;
  /** unsaved edits, so the sheet asks before going back or closing */
  onDirtyChange: (isDirty: boolean) => void;
};

// username, name, bio, interests, song and gender: a page of the settings sheet
export function PersonalDetailsPage({
  profile,
  onSaved,
  onDirtyChange,
}: PersonalDetailsPageProps) {
  const { t } = useTranslation();
  const posthog = usePostHog();
  const { mutateAsync: updateProfile, isPending } = useUpdateMyProfile();
  const {
    control,
    handleSubmit,
    setError,
    formState: { isDirty },
  } = useForm<ProfileDetailsFormValues>({
    resolver: zodResolver(profileDetailsSchema),
    // follows the saved profile, so the next opening starts from it
    values: { ...toDetailsValues(profile), username: profile.username ?? "" },
    mode: "onChange",
  });
  // the API rejects changing a saved gender (gender_immutable)
  const isGenderLocked = Boolean(profile.gender);
  const handleSavePress = handleSubmit(
    async ({ interests, songUrl, gender, username, ...values }) => {
      try {
        await updateProfile({
          ...values,
          interests: splitInterests(interests),
          songUrl: songUrl.trim(),
          ...(isGenderLocked || !gender ? {} : { gender }),
          // sent only when set and changed: a username can change once every 30 days
          ...(!username || username === profile.username ? {} : { username }),
        });
        toast.success(t("app.saved"));
        onSaved();
      } catch (error) {
        const errorKey = apiErrorKey(error, "apiState.profileSaveError");
        // the field is at the top of the sheet, maybe scrolled away: the toast says it too
        if (Object.values(PROFILE_UPDATE_CODES).includes(errorKey))
          setError("username", { message: errorKey });
        toast.error(t(errorKey));
      }
    },
    ({ firstName, lastName }) => {
      captureAction(posthog, "profile_form", "validation_failed");
      // a name saved before the Latin rule can be the only thing wrong, scrolled away: the toast says it too
      const nameError = (firstName ?? lastName)?.message;
      if (nameError) toast.error(t(nameError));
    },
  );
  const isUnsaved = isDirty && !isPending;
  // the sheet's back chevron and backdrop live outside this page
  useEffect(() => onDirtyChange(isUnsaved), [isUnsaved, onDirtyChange]);

  return (
    <View style={styles.page}>
      <Controller
        control={control}
        name="username"
        render={({ field, fieldState }) => (
          <UsernameField
            isInSheet
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            errorKey={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="firstName"
        render={({ field, fieldState }) => {
          // names are saved trimmed, so the field shows them that way
          const handleBlur = () => {
            field.onChange(field.value.trim());
            field.onBlur();
          };
          return (
            <UIInput
              isInSheet
              captionText={t("app.firstName")}
              keyboardType="ascii-capable"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={handleBlur}
              errorText={
                fieldState.error?.message && t(fieldState.error.message)
              }
              maxChars={100}
            />
          );
        }}
      />
      <Controller
        control={control}
        name="lastName"
        render={({ field, fieldState }) => {
          // names are saved trimmed, so the field shows them that way
          const handleBlur = () => {
            field.onChange(field.value.trim());
            field.onBlur();
          };
          return (
            <UIInput
              isInSheet
              captionText={t("app.lastName")}
              keyboardType="ascii-capable"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={handleBlur}
              errorText={
                fieldState.error?.message && t(fieldState.error.message)
              }
              maxChars={100}
            />
          );
        }}
      />
      <Controller
        control={control}
        name="bio"
        render={({ field, fieldState }) => (
          <UIInput
            // iOS keeps a multiline field's height when its text is set from code (the saved bio comes
            // back): a new field fits it
            key={profile.bio ?? ""}
            isInSheet
            captionText={t("students.bio")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={500}
            multiline
          />
        )}
      />
      <Controller
        control={control}
        name="interests"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("students.interests")}
            placeholder={t("students.interestsHint")}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="songUrl"
        render={({ field, fieldState }) => (
          <UIInput
            isInSheet
            captionText={t("students.song")}
            placeholder="https://…"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
            maxChars={500}
            autoCapitalize="none"
            inputMode="url"
          />
        )}
      />
      <Controller
        control={control}
        name="gender"
        render={({ field }) => (
          <View style={styles.group}>
            <UIText size="xs" weight="semibold" color="secondary">
              {t("students.gender")}
            </UIText>
            <View style={styles.chips}>
              {GENDERS.map((value) => (
                <UIChip
                  key={value}
                  label={t(GENDER_LABELS[value])}
                  leading={<GenderIcon gender={value} />}
                  selected={field.value === value}
                  onPress={
                    isGenderLocked ? undefined : () => field.onChange(value)
                  }
                />
              ))}
            </View>
            {isGenderLocked ? null : (
              <UIText size="xs" color="secondary">
                {t("students.genderHint")}
              </UIText>
            )}
          </View>
        )}
      />
      {/* Save shows once something changed, pinned above the keyboard */}
      {isDirty ? (
        <UISheetFooter
          actionLabel={t("apiState.save")}
          isActionDisabled={isPending}
          isActionLoading={isPending}
          onActionPress={handleSavePress}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.vs(14),
  },
  group: {
    gap: theme.vs(8),
  },
  chips: {
    flexDirection: "row",
    gap: theme.s(8),
  },
}));
