import { usePostHog } from "posthog-react-native";
import { captureAction, autoComplete, CELL_COUNT, apiErrorKey } from "@/utils";
import { otpDefaultValues, otpSchema, type OtpSchema } from "@/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams, usePathname } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import { useClearByFocusCell } from "react-native-confirmation-code-field";
import { useRequestOtpCode, useVerifyOtpCode } from "./auth";
import { useVerifyStudentEmail } from "./useVerification";
import { useTranslation } from "react-i18next";

export const useOtpScreen = () => {
  const { t } = useTranslation();
  const { university = "", referralCode } = useLocalSearchParams<{
    university?: string;
    referralCode?: string;
  }>();
  const { mutateAsync: requestCode, isPending: isRequesting } =
    useRequestOtpCode();
  const { mutateAsync: verifyCode, isPending: isVerifying } =
    useVerifyOtpCode();
  // the same screen verifies a signed-in Google/Apple account from its profile (/verify/otp)
  const isVerifyingAccount = usePathname().startsWith("/verify");
  const { mutateAsync: verifyEmail, isPending: isVerifyingEmail } =
    useVerifyStudentEmail();
  const isPending = isRequesting || isVerifying || isVerifyingEmail;

  const form = useForm<OtpSchema>({
    resolver: zodResolver(otpSchema),
    defaultValues: otpDefaultValues,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitted },
  } = form;

  const step = useWatch({ control, name: "step" });
  const email = useWatch({ control, name: "email" });
  const code = useWatch({ control, name: "code" });
  const isEmailStep = step === "email";

  const onEmailChange = (value: string) => {
    setValue("email", value, {
      shouldValidate: isSubmitted && isEmailStep,
    });
  };

  const onCodeChange = (value: string) => {
    // validate only on submit; typing just clears the previous error
    setValue("code", value);
    if (errors.code) clearErrors("code");
  };

  const posthog = usePostHog();
  const onButtonPress = handleSubmit(
    async (data) => {
      if (!university) {
        router.replace(isVerifyingAccount ? "/verify" : "/(auth)");
        return;
      }

      try {
        if (data.step === "email") {
          await requestCode({ email: data.email, university });
          setValue("step", "code");
          setValue("code", "");
        } else if (isVerifyingAccount) {
          await verifyEmail({
            code: data.code,
            email: data.email,
            university,
          });
        } else {
          await verifyCode({
            code: data.code,
            email: data.email,
            university,
            referralCode,
          });
        }
      } catch (error) {
        const errorMessage = apiErrorKey(error, "common.tryAgain");
        setError(data.step, {
          message: errorMessage,
        });
      }
    },
    () => captureAction(posthog, "otp_form", "validation_failed"),
  );

  const onResendPress = async () => {
    try {
      await requestCode({ email, university });
    } catch {
      setError("code", { message: "otp.sendFailed" });
    }
  };

  const onBackPress = () => {
    if (isEmailStep) {
      router.back();
      return;
    }

    clearErrors();
    setValue("step", "email");
  };

  const [props, getCellOnLayoutHandler] = useClearByFocusCell({
    value: code,
    setValue: onCodeChange,
  });

  const topText = isEmailStep
    ? t("otp.provideUniversityEmail")
    : t("otp.checkInbox");
  const bottomText = isEmailStep
    ? t("otp.emailInstructions")
    : t("otp.codeSent", { email });
  const buttonText = isEmailStep
    ? t("otp.sendCode")
    : t("otp.verifyAndContinue");
  const backText = isEmailStep
    ? t("auth.backToUniversities")
    : t("otp.changeEmail");
  const iconName: "send" | "check" = isEmailStep ? "send" : "check";
  const isButtonDisabled =
    isPending || (!isEmailStep && code.length !== CELL_COUNT);

  return {
    form,
    email,
    onEmailChange,
    emailError: errors.email?.message ? t(errors.email.message) : undefined,
    emailPlaceholder: t("otp.emailPlaceholder"),
    code,
    codeError: errors.code?.message ? t(errors.code.message) : undefined,
    onCodeChange,
    onButtonPress,
    onBackPress,
    onResendPress,
    isRequesting,
    props,
    getCellOnLayoutHandler,
    cellCount: CELL_COUNT,
    autoComplete,
    topText,
    bottomText,
    buttonText,
    backText,
    iconName,
    isEmailStep,
    isButtonDisabled,
  };
};
