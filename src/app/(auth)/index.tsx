import { useFeatureFlag } from "posthog-react-native";
import type { LoginMethod } from "@/@types";
import {
  AuthPage,
  AuthTerms,
  DrawnIcon,
  SocialSignInButton,
} from "@/components";
import { getLastLoginMethod } from "@/store";
import { UIButton, UIText } from "@/ui";
import {
  DRAWN_ICON_TURN_MS,
  UNIVERSITY_ICON,
  isAppleSignInAvailable,
  isGoogleSignInConfigured,
  isUniversityRequired,
} from "@/utils";
import { useSocialSignIn } from "@/hooks";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSession } from "@/contexts";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { useTranslation } from "react-i18next";

const buttonEntering = FadeInDown.duration(380).delay(400);

// how to sign in: the university (USOS or an email code), Apple or Google; a new account picks its university next
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { referralCode } = useLocalSearchParams<{ referralCode?: string }>();
  const { isGuest, startGuest } = useSession();
  const isGuestModeEnabled = useFeatureFlag("guest_mode") === true;
  // on for everyone; off hides Apple and Google if they ever need switching off
  const isSocialLoginEnabled = useFeatureFlag("social_login") === true;
  const showsGoogle = isSocialLoginEnabled && isGoogleSignInConfigured;
  const showsApple = isSocialLoginEnabled && isAppleSignInAvailable;
  const lastLoginMethod = getLastLoginMethod();
  // set by this screen's own button, so a guest who came back here to sign in is not sent away again
  const [isBrowsing, setIsBrowsing] = useState(false);
  const { mutate: signInApple, isPending: isAppleSigningIn } =
    useSocialSignIn("apple");
  const { mutate: signInGoogle, isPending: isGoogleSigningIn } =
    useSocialSignIn("google");

  const openUniversities = (method: LoginMethod) =>
    router.push({ pathname: "/university", params: { method, referralCode } });
  const handleUniversityPress = () => openUniversities("university");
  // an existing Google or Apple account signs in at once; a new one picks its university next
  const handleApplePress = () =>
    signInApple(undefined, { onError: handleAppleError });
  const handleGooglePress = () =>
    signInGoogle(undefined, { onError: handleGoogleError });
  const handleAppleError = (error: Error) =>
    isUniversityRequired(error) ? openUniversities("apple") : undefined;
  const handleGoogleError = (error: Error) =>
    isUniversityRequired(error) ? openUniversities("google") : undefined;
  const handleBrowsePress = () => {
    // a guest got here from a sign-in button, over the tabs they were browsing
    if (isGuest) return router.back();
    startGuest();
    setIsBrowsing(true);
  };

  return (
    <AuthPage
      topText={t("auth.signIn")}
      bottomText={t("auth.chooseMethod")}
      // last time with Google or Apple: the same way keeps their account
      noticeText={
        isSocialLoginEnabled &&
        lastLoginMethod &&
        lastLoginMethod !== "university"
          ? t("auth.lastUsed", {
              method: lastLoginMethod === "google" ? "Google" : "Apple",
            })
          : undefined
      }
    >
      {/* the guest routes open once the navigator knows the guest, a render after the press; beside
          the page, so it stays on screen while the tabs fade in */}
      {isBrowsing && isGuest ? <Redirect href="/(tabs)/study" /> : null}
      <Animated.View entering={buttonEntering} style={styles.actions}>
        <UIButton
          onPress={handleUniversityPress}
          style={styles.row}
          size="rg"
          radius="sm"
        >
          <DrawnIcon
            icon={UNIVERSITY_ICON}
            uniProps={(theme) => ({ color: theme.colors.ink })}
          />
          <UIText weight="semibold" size="md" color="black">
            {t("auth.continueWithUniversity")}
          </UIText>
        </UIButton>
        {showsApple ? (
          <SocialSignInButton
            provider="apple"
            label={t("auth.continueWithApple")}
            onPress={handleApplePress}
            loading={isAppleSigningIn}
            disabled={isGoogleSigningIn}
            delayMs={DRAWN_ICON_TURN_MS}
          />
        ) : null}
        {showsGoogle ? (
          <SocialSignInButton
            provider="google"
            label={t("auth.continueWithGoogle")}
            onPress={handleGooglePress}
            loading={isGoogleSigningIn}
            disabled={isAppleSigningIn}
            delayMs={DRAWN_ICON_TURN_MS * 2}
          />
        ) : null}
      </Animated.View>
      {/* someone choosing how to sign in looks around the Nauka tab first, read-only; the only way in to
          guest mode, so the flag closes it here */}
      {isGuestModeEnabled ? (
        <UIButton
          type="ghost"
          size="rg"
          radius="sm"
          onPress={handleBrowsePress}
        >
          <UIText weight="semibold" size="md">
            {t("guest.browse")}
          </UIText>
        </UIButton>
      ) : null}
      <AuthTerms />
    </AuthPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    gap: theme.vs(10),
  },
  row: {
    flexDirection: "row",
    gap: theme.s(10),
  },
}));
