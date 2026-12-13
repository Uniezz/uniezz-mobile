import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { LoginMethod } from "@/@types";
import {
  AuthPage,
  AuthTerms,
  RowPicker,
  SocialSignInButton,
} from "@/components";
import { useSocialSignIn, useUniversities, useUsosSignIn } from "@/hooks";
import {
  Icon,
  UIButton,
  UIFadeScrollView,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import { UNIVERSITY_SHORT_NAMES } from "@/utils";

// the university to sign in with: through USOS or an email code, or, for Google and Apple, the university
// a new account starts at (the student verifies it later in the profile)
export default function UniversityScreen() {
  const { t } = useTranslation();
  const { method = "university", referralCode } = useLocalSearchParams<{
    method?: LoginMethod;
    referralCode?: string;
  }>();
  const isSocial = method !== "university";
  // none until the student taps one (-1), so nobody signs in at the first university by accident
  const [selected, setSelected] = useState(-1);
  const signInWithUsos = useUsosSignIn();
  const [isOpeningUsos, setIsOpeningUsos] = useState(false);
  const { mutate: signInSocial, isPending: isSocialSigningIn } =
    useSocialSignIn(method === "apple" ? "apple" : "google");
  const {
    data: allUniversities = [],
    isPending,
    isError,
    refetch,
  } = useUniversities();
  // DOCUMENT universities have neither USOS nor a student email: only Google and Apple reach them
  const universities = isSocial
    ? allUniversities
    : allUniversities.filter(({ authMethod }) => authMethod !== "DOCUMENT");
  const selectedUniversity = universities[selected];
  const selectedAuthMethod = selectedUniversity?.authMethod;
  const items = universities.map(({ id, name }) => ({
    leading: <UIUniversityLogo id={id} size="sm" />,
    topText: UNIVERSITY_SHORT_NAMES[id] ?? name,
    bottomText: UNIVERSITY_SHORT_NAMES[id] ? name : undefined,
  }));
  const buttonText = isSocial
    ? t(
        method === "apple"
          ? "auth.continueWithApple"
          : "auth.continueWithGoogle",
      )
    : t("auth.continueWith", {
        method:
          selectedAuthMethod === "OTP"
            ? t("auth.emailCode")
            : (selectedAuthMethod ?? t("auth.university")),
      });

  const handleRetryPress = () => refetch();
  const handleBackPress = () => router.back();
  const handleContinuePress = () => {
    if (!selectedUniversity) return;
    if (isSocial) return signInSocial(selectedUniversity.id);
    if (selectedUniversity.authMethod === "USOS") {
      // the button spins until the USOS page closes, so a second tap does not open it again
      setIsOpeningUsos(true);
      return signInWithUsos({
        university: selectedUniversity.id,
        referralCode,
      }).finally(() => setIsOpeningUsos(false));
    }
    router.push({
      pathname: "/otp",
      params: { university: selectedUniversity.id, referralCode },
    });
  };

  return (
    <AuthPage
      topText={t("auth.yourUniversity")}
      bottomText={t(
        isSocial ? "auth.chooseUniversitySocial" : "auth.chooseUniversity",
      )}
    >
      {isPending ? (
        <UIText color="gray">{t("auth.loadingUniversities")}</UIText>
      ) : isError ? (
        <UIButton onPress={handleRetryPress} type="secondary">
          <UIText>{t("auth.universitiesLoadError")}</UIText>
        </UIButton>
      ) : items.length === 0 ? (
        <UIText color="gray">{t("auth.noUniversities")}</UIText>
      ) : (
        <UIFadeScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
        >
          <RowPicker
            appearance="inset"
            onItemPress={setSelected}
            items={items}
            selectedItem={selected}
          />
        </UIFadeScrollView>
      )}
      <Animated.View entering={FadeInDown.duration(380).delay(200)}>
        {/* Google and Apple keep the button they were picked with on the first step: their logo, not the shield */}
        {isSocial ? (
          <SocialSignInButton
            provider={method === "apple" ? "apple" : "google"}
            label={buttonText}
            onPress={handleContinuePress}
            loading={isSocialSigningIn}
            disabled={!selectedUniversity}
          />
        ) : (
          <UIButton
            onPress={handleContinuePress}
            disabled={!selectedUniversity}
            loading={isOpeningUsos}
            style={styles.continueButton}
            size="rg"
            radius="sm"
          >
            <Icon
              name="shield-check"
              size={20}
              uniProps={(theme) => ({ color: theme.colors.ink })}
            />
            <UIText weight="semibold" size="md" color="black">
              {buttonText}
            </UIText>
          </UIButton>
        )}
      </Animated.View>
      <UIButton
        type="ghost"
        size="rg"
        radius="sm"
        onPress={handleBackPress}
        style={styles.continueButton}
      >
        <Icon
          name="arrow-left"
          size={18}
          uniProps={(theme) => ({ color: theme.colors.white60 })}
        />
        <UIText weight="semibold" color="secondary">
          {t("auth.backToSignIn")}
        </UIText>
      </UIButton>
      <AuthTerms />
    </AuthPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  continueButton: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
    marginBottom: theme.vs(16),
  },
}));
