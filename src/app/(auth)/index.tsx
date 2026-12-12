import { useFeatureFlag } from "posthog-react-native";
import type { LoginMethod } from "@/@types";
import { AuthPage, DrawnIcon } from "@/components";
import { getLastLoginMethod } from "@/store";
import { UIButton, UIText } from "@/ui";
import {
  APPLE_ICON,
  DRAWN_ICON_TURN_MS,
  GOOGLE_ICON,
  UNIVERSITY_ICON,
  isAppleSignInAvailable,
  isGoogleSignInConfigured,
} from "@/utils";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSession } from "@/contexts";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { useTranslation } from "react-i18next";

const buttonEntering = FadeInDown.duration(380).delay(400);

// how to sign in: the university (USOS or an email code), Apple or Google; each picks the university next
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

  const openUniversities = (method: LoginMethod) =>
    router.push({ pathname: "/university", params: { method, referralCode } });
  const handleUniversityPress = () => openUniversities("university");
  const handleApplePress = () => openUniversities("apple");
  const handleGooglePress = () => openUniversities("google");
  const handleBrowsePress = () => {
    // a guest got here from a sign-in button, over the tabs they were browsing
    if (isGuest) return router.back();
    startGuest();
    setIsBrowsing(true);
  };

  return (
    <AuthPage topText={t("auth.signIn")} bottomText={t("auth.chooseMethod")}>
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
        {/* Apple's logo and wording on a white-outlined dark button, as its guidelines allow; the same
            size and weight as Google's, as App Review asks */}
        {showsApple ? (
          <UIButton
            type="secondary"
            size="rg"
            radius="sm"
            onPress={handleApplePress}
            style={styles.socialButton}
          >
            <DrawnIcon
              icon={APPLE_ICON}
              delayMs={DRAWN_ICON_TURN_MS}
              uniProps={(theme) => ({ color: theme.colors.white })}
            />
            <UIText weight="semibold" size="md">
              {t("auth.continueWithApple")}
            </UIText>
          </UIButton>
        ) : null}
        {showsGoogle ? (
          <UIButton
            type="secondary"
            size="rg"
            radius="sm"
            onPress={handleGooglePress}
            style={styles.socialButton}
          >
            <DrawnIcon icon={GOOGLE_ICON} delayMs={DRAWN_ICON_TURN_MS * 2} />
            <UIText weight="semibold" size="md">
              {t("auth.continueWithGoogle")}
            </UIText>
          </UIButton>
        ) : null}
        {/* last time with Google or Apple: the same way keeps their account */}
        {isSocialLoginEnabled &&
        lastLoginMethod &&
        lastLoginMethod !== "university" ? (
          <UIText size="sm" color="secondary" style={styles.center}>
            {t("auth.lastUsed", {
              method: lastLoginMethod === "google" ? "Google" : "Apple",
            })}
          </UIText>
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
      <UIText size="sm" color="secondary" style={styles.note}>
        {t("auth.passwordPrivacy")}
      </UIText>
    </AuthPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    gap: theme.vs(10),
  },
  center: {
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    gap: theme.s(10),
  },
  // see-through with a brighter outline than the secondary button's, as in the chosen mock-up
  socialButton: {
    flexDirection: "row",
    gap: theme.s(10),
    backgroundColor: "transparent",
    borderColor: theme.colors.white20,
  },
  note: {
    textAlign: "center",
    paddingTop: theme.vs(14),
    paddingBottom: theme.vs(8),
  },
}));
