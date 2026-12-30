import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { Redirect, router } from "expo-router";
import { useFeatureFlag, usePostHog } from "posthog-react-native";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Keyboard, View, Platform } from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { PersonalDetailsFormValues, UsernameFormValues } from "@/@types";
import { AuthPage } from "@/components/auth";
import { GreetStep } from "@/components/onboarding";
import { RedeemInviteCard } from "@/components/rewards";
import {
  GenderIcon,
  ProgrammeCard,
  ProgrammesSheet,
  UsernameField,
} from "@/components/profile";
import { StudentIdCard } from "@/components/verify";
import {
  useCompleteOnboarding,
  useMyVerification,
  useMyProfile,
  usePickProfileImage,
  useRequestNotificationPermission,
  useUpdateMyProfile,
} from "@/hooks";
import { personalDetailsSchema, usernameSchema } from "@/schemas";
import { isGreetPromptDue, markGreetPromptShown } from "@/store";
import { vs } from "@/theme/scale";
import {
  UIPressable,
  Icon,
  UIChip,
  UIAvatar,
  UIButton,
  UIGlass,
  UIInput,
  UIPage,
  UISpinner,
  UIText,
  UIBlur,
} from "@/ui";
import {
  captureAction,
  GENDER_LABELS,
  GENDERS,
  ONBOARDING_FOOTER_HEIGHT,
  ONBOARDING_PHOTO_GLOW_BLUR,
  ONBOARDING_PHOTO_GLOW_SPREAD,
  ONBOARDING_STEPS,
  PROFILE_UPDATE_CODES,
  splitInterests,
  toDetailsValues,
  apiErrorKey,
} from "@/utils";

// first sign-in onboarding, as on web: photo, details, programmes, an optional invite code, then the
// verification for a Google or Apple account, or a first message for a verified one. It shows until the profile's
// onboardedAt is set; finishing sets it for good, on every device, and Skip passes over one step
export default function OnboardingScreen() {
  const { t } = useTranslation();
  const posthog = usePostHog();
  const { data: profile, isPending, isError } = useMyProfile();
  const { mutateAsync: updateProfile, isPending: isSaving } =
    useUpdateMyProfile();
  const { pickImage: handlePhotoPress, isPending: isUploadingPhoto } =
    usePickProfileImage("avatar");
  const { mutateAsync: completeOnboarding, isPending: isCompleting } =
    useCompleteOnboarding();
  // loaded ahead, so the verification opens without a spinner
  useMyVerification(profile?.verified === false);
  const { mutate: requestNotifications } = useRequestNotificationPermission();
  const isChatEnabled = useFeatureFlag("chat") !== false;
  const programmesRef = useRef<BottomSheetModal>(null);
  const { bottom: bottomInset } = useSafeAreaInsets();
  const [openedStep, setStep] = useState(0);
  const {
    control,
    handleSubmit,
    formState: { isDirty },
  } = useForm<PersonalDetailsFormValues>({
    resolver: zodResolver(personalDetailsSchema),
    values: profile && toDetailsValues(profile),
    resetOptions: { keepDirtyValues: true },
  });
  // its own form: the details form would also validate fields of a step not shown yet
  const {
    control: usernameControl,
    handleSubmit: handleUsernameSubmit,
    setError: setUsernameError,
  } = useForm<UsernameFormValues>({
    resolver: zodResolver(usernameSchema),
    // the profile can arrive after the first render, and `values` lands an effect later: the field starts empty
    defaultValues: { username: "" },
    values: profile && { username: profile.username ?? "" },
    resetOptions: { keepDirtyValues: true },
  });

  if (isPending) {
    return (
      <UIPage style={styles.loading}>
        <UISpinner />
      </UIPage>
    );
  }
  // finished or skipped (here or on another device), with a username: straight to the feed, for a verified
  // student once in a few days through the students to write to
  if (isError || (profile.onboardedAt && profile.username)) {
    const opensGreet = isChatEnabled && profile?.verified && isGreetPromptDue();
    return <Redirect href={opensGreet ? "/greet" : "/feed"} />;
  }

  // a student who onboarded before usernames existed gets only that step; once it is saved, the Redirect
  // above takes over
  const steps = profile.onboardedAt
    ? (["username"] as const)
    : ONBOARDING_STEPS.filter(
        (item) =>
          (item !== "verify" || profile.verified === false) &&
          (item !== "greet" || (profile.verified && isChatEnabled)),
      );
  // the chat flag can arrive late and take the last step away
  const step = Math.min(openedStep, steps.length - 1);
  const key = steps[step]!;
  const isLast = step === steps.length - 1;
  const nextLabel =
    key === "verify"
      ? "verify.verify"
      : isLast
        ? "onboarding.finish"
        : "onboarding.next";
  const programmes = profile.programmes ?? [];
  const isBusy = isSaving || isUploadingPhoto || isCompleting;
  // Skip moves on without saving; the API needs the username before onboarding can finish, so that step
  // has none, and the last step finishes instead; skipping the verification finishes too
  const canSkip = key === "verify" || (!isLast && key !== "username");
  // the API rejects changing a saved gender (gender_immutable)
  const isGenderLocked = Boolean(profile.gender);

  // once the API stored it, onboardedAt is in the profile and the Redirect above takes over
  const goToFeed = async (opensVerify = false) => {
    // the Redirect above would open the same students again
    if (key === "greet") markGreetPromptShown();
    // asked before the feed replaces this screen; a refusal still lets the student in
    requestNotifications();
    // both at once, not after the save, so the feed never flashes first; Back leads to it
    if (opensVerify) {
      router.replace("/feed");
      router.push("/verify");
    }
    try {
      await completeOnboarding();
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  const saveDetails = handleSubmit(
    async ({ interests, songUrl, gender, ...values }) => {
      try {
        if (isDirty)
          await updateProfile({
            ...values,
            interests: splitInterests(interests),
            songUrl: songUrl.trim(),
            ...(isGenderLocked || !gender ? {} : { gender }),
          });
        setStep(step + 1);
      } catch (error) {
        toast.error(t(apiErrorKey(error, "apiState.profileSaveError")));
      }
    },
    () => captureAction(posthog, "profile_form", "validation_failed"),
  );
  const saveUsername = handleUsernameSubmit(async ({ username }) => {
    try {
      // sent only when changed: a username can change once every 30 days
      if (username !== profile.username) await updateProfile({ username });
      setStep(step + 1);
    } catch (error) {
      const errorKey = apiErrorKey(error, "apiState.profileSaveError");
      if (Object.values(PROFILE_UPDATE_CODES).includes(errorKey))
        return setUsernameError("username", { message: errorKey });
      toast.error(t(errorKey));
    }
  });
  const handleNextPress = () => {
    if (key === "username") return saveUsername();
    if (key === "verify") return goToFeed(true);
    if (isLast) return goToFeed();
    if (key === "details") return saveDetails();
    setStep(step + 1);
  };
  const handleBackPress = () => setStep(step - 1);
  const handleSkipPress = () =>
    key === "verify" ? goToFeed() : setStep(step + 1);
  // a field's keyboard would cover the sheet
  const handleProgrammesPress = () => {
    Keyboard.dismiss();
    programmesRef.current?.present();
  };

  return (
    <AuthPage
      topText={t(`onboarding.${key}.title`)}
      revealsTitle
      bottomText={
        key === "greet" ? undefined : t(`onboarding.${key}.description`)
      }
      // Skip sits beside the title, where it is looked for, so the footer holds one choice
      titleAction={
        canSkip ? (
          <UIPressable
            hitSlop={12}
            accessibilityRole="button"
            disabled={isBusy}
            onPress={handleSkipPress}
          >
            <UIText weight="semibold" color="secondary" style={styles.skip}>
              {t(key === "verify" ? "guest.later" : "onboarding.skip")}
            </UIText>
          </UIPressable>
        ) : null
      }
    >
      <View onTouchStart={Keyboard.dismiss} style={styles.progress}>
        {steps.map((item, index) => (
          <View key={item} style={styles.segment(index <= step)} />
        ))}
      </View>
      <KeyboardAwareScrollView
        // keeps the focused field above the footer, not just the keyboard
        bottomOffset={vs(ONBOARDING_FOOTER_HEIGHT)}
        style={styles.content}
        contentContainerStyle={styles.fields}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {key === "photo" ? (
          <View style={styles.photoStep}>
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel={t("app.changePhoto")}
              disabled={isUploadingPhoto}
              onPress={handlePhotoPress}
              style={styles.photo}
            >
              <UIAvatar
                size="hero"
                color="borderless"
                imageSrc={profile.avatarUrl}
              />
              <UIGlass radius={22} style={styles.photoBadge}>
                {isUploadingPhoto ? (
                  <UISpinner />
                ) : (
                  <Icon name="camera" size={20} />
                )}
              </UIGlass>
            </UIPressable>
            <UIText size="sm" color="secondary" style={styles.photoHint}>
              {t("onboarding.photo.hint")}
            </UIText>
          </View>
        ) : null}
        {key === "username" ? (
          <Controller
            control={usernameControl}
            name="username"
            render={({ field, fieldState }) => (
              <UsernameField
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                errorKey={fieldState.error?.message}
              />
            )}
          />
        ) : null}
        {key === "details" ? (
          <>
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
                          isGenderLocked
                            ? undefined
                            : () => field.onChange(value)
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
            <Controller
              control={control}
              name="bio"
              render={({ field, fieldState }) => (
                <UIInput
                  captionText={t("students.bio")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  errorText={
                    fieldState.error?.message && t(fieldState.error.message)
                  }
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
                  captionText={t("students.interests")}
                  placeholder={t("students.interestsHint")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  errorText={
                    fieldState.error?.message && t(fieldState.error.message)
                  }
                />
              )}
            />
            <Controller
              control={control}
              name="songUrl"
              render={({ field, fieldState }) => (
                <UIInput
                  captionText={t("students.song")}
                  placeholder="https://…"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  errorText={
                    fieldState.error?.message && t(fieldState.error.message)
                  }
                  maxChars={500}
                  autoCapitalize="none"
                  inputMode="url"
                />
              )}
            />
          </>
        ) : null}
        {key === "invite" ? <RedeemInviteCard isPlain /> : null}
        {key === "verify" ? (
          <View style={styles.verifyStep}>
            <StudentIdCard side="front" />
          </View>
        ) : null}
        {key === "greet" ? <GreetStep /> : null}
        {key === "programmes" ? (
          <>
            {programmes.map((item) => (
              <ProgrammeCard key={item.id} programme={item} />
            ))}
            <UIButton
              type="secondary"
              radius="sm"
              onPress={handleProgrammesPress}
              style={styles.programmesButton}
            >
              <Icon name={programmes.length ? "pencil" : "plus"} size={20} />
              <UIText weight="semibold">
                {t(programmes.length ? "app.edit" : "app.addProgramme")}
              </UIText>
            </UIButton>
          </>
        ) : null}
      </KeyboardAwareScrollView>
      {/* UIPage already pads the home indicator, so the footer lifts by the rest of the keyboard */}
      <KeyboardStickyView
        offset={{ opened: bottomInset }}
        style={styles.footer}
      >
        <UIBlur intensity={50} tint="dark" style={styles.footerBlur} />
        <View style={styles.actions}>
          {step > 0 ? (
            <UIButton
              type="secondary"
              radius="sm"
              accessibilityRole="button"
              accessibilityLabel={t("app.back")}
              disabled={isBusy}
              onPress={handleBackPress}
              style={styles.back}
            >
              <Icon name="chevron-left" size={22} />
            </UIButton>
          ) : null}
          <UIButton
            radius="sm"
            disabled={isBusy}
            onPress={handleNextPress}
            style={styles.next}
          >
            <UIText weight="semibold" color="black">
              {t(nextLabel)}
            </UIText>
            <Icon
              name={isLast && key !== "verify" ? "check" : "chevron-right"}
              size={20}
              uniProps={(theme) => ({ color: theme.colors.ink })}
            />
          </UIButton>
        </View>
      </KeyboardStickyView>
      <ProgrammesSheet
        ref={programmesRef}
        programmes={programmes}
        universityId={profile.universityId}
      />
    </AuthPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  loading: {
    alignItems: "center",
    justifyContent: "center",
  },
  // a link, not a button
  skip: {
    textDecorationLine: "underline",
  },
  progress: {
    flexDirection: "row",
    gap: theme.s(6),
    paddingBottom: theme.vs(20),
  },
  segment: (isReached: boolean) => ({
    flex: 1,
    height: theme.vs(4),
    borderRadius: theme.vs(999),
    backgroundColor: isReached ? theme.colors.white : theme.colors.white10,
  }),
  // fills the page, so the actions stay at the bottom on every step
  content: {
    flex: 1,
    // edge to edge, so the students' cards scroll past the page's side padding
    marginHorizontal: -theme.s(20),
  },
  // the footer floats over the end of the content
  fields: {
    flexGrow: 1,
    gap: theme.vs(16),
    paddingHorizontal: theme.s(20),
    paddingBottom: theme.vs(ONBOARDING_FOOTER_HEIGHT + 16),
  },
  group: {
    gap: theme.vs(8),
  },
  chips: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  // the scroll view clips the glow, so the step leaves room for all of it (blur + spread)
  photoStep: {
    alignItems: "center",
    gap: theme.vs(20),
    paddingTop: theme.vs(
      ONBOARDING_PHOTO_GLOW_BLUR + ONBOARDING_PHOTO_GLOW_SPREAD,
    ),
    paddingBottom: theme.vs(24),
  },
  // the purple glow around the photo, as on web
  photo: {
    borderRadius: theme.vs(999),
    boxShadow: `0 0 ${theme.vs(ONBOARDING_PHOTO_GLOW_BLUR)}px ${theme.vs(ONBOARDING_PHOTO_GLOW_SPREAD)}px ${theme.colors.purple20}`,
  },
  photoBadge: {
    position: "absolute",
    right: theme.vs(4),
    bottom: theme.vs(4),
    width: theme.vs(44),
    height: theme.vs(44),
    alignItems: "center",
    justifyContent: "center",
  },
  photoHint: {
    maxWidth: theme.s(240),
    textAlign: "center",
  },
  // the card in the middle of the free space above the footer
  verifyStep: {
    flex: 1,
    justifyContent: "center",
  },
  programmesButton: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  // floats over the content edge to edge, and on under the home indicator so nothing shows below it
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -rt.insets.bottom,
    paddingTop: theme.vs(12),
    paddingHorizontal: theme.s(20),
    paddingBottom: theme.vs(8) + rt.insets.bottom,
    overflow: "hidden",
  },
  footerBlur: {
    ...StyleSheet.absoluteFillObject,
    // Android has no real blur: an opaque fill, so nothing scrolls through
    backgroundColor:
      Platform.OS === "android" ? theme.colors.ink : theme.colors.ink40,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  next: {
    flex: 1,
    width: "auto",
    flexDirection: "row",
    gap: theme.s(6),
  },
  // a square as tall as Next
  back: {
    width: theme.vs(47),
  },
}));
