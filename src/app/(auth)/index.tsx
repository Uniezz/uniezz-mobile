import { useFeatureFlag } from "posthog-react-native";
import { AuthPage, RowPicker } from "@/components";
import { useUniversities, useUsosSignIn } from "@/hooks";
import {
  Icon,
  UIButton,
  UIFadeScrollView,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import { UNIVERSITY_SHORT_NAMES } from "@/utils";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSession } from "@/contexts";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { useTranslation } from "react-i18next";

const buttonEntering = FadeInDown.duration(380).delay(400);

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { referralCode } = useLocalSearchParams<{ referralCode?: string }>();
  const [selected, setSelected] = useState<number>(0);
  const signInWithUsos = useUsosSignIn();
  const { isGuest, startGuest } = useSession();
  const isGuestModeEnabled = useFeatureFlag("guest_mode") === true;
  // set by this screen's own button, so a guest who came back here to sign in is not sent away again
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [isOpeningUsos, setIsOpeningUsos] = useState(false);
  const {
    data: universities = [],
    isPending,
    isError,
    refetch,
  } = useUniversities();
  const selectedUniversity = universities[selected];
  const selectedAuthMethod = selectedUniversity?.authMethod;
  const items = universities.map(({ id, name }) => ({
    leading: <UIUniversityLogo id={id} size="sm" />,
    topText: UNIVERSITY_SHORT_NAMES[id] ?? name,
    bottomText: UNIVERSITY_SHORT_NAMES[id] ? name : undefined,
  }));

  const handleRetryPress = () => refetch();
  const handleBrowsePress = () => {
    // a guest got here from a sign-in button, over the tabs they were browsing
    if (isGuest) return router.back();
    startGuest();
    setIsBrowsing(true);
  };

  const handleContinuePress = () => {
    if (!selectedUniversity) {
      return;
    }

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
      topText={t("auth.signIn")}
      bottomText={t("auth.chooseUniversity")}
    >
      {/* the guest routes open once the navigator knows the guest, a render after the press; beside
          the page, so it stays on screen while the tabs fade in */}
      {isBrowsing && isGuest ? <Redirect href="/(tabs)/study" /> : null}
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
      <Animated.View entering={buttonEntering}>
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
            {t("auth.continueWith", {
              method:
                selectedAuthMethod === "OTP"
                  ? t("auth.emailCode")
                  : (selectedAuthMethod ?? t("auth.university")),
            })}
          </UIText>
        </UIButton>
      </Animated.View>
      {/* someone choosing a university looks around the Nauka tab first, read-only; the only way in to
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
  continueButton: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
    marginBottom: theme.vs(16),
  },
  note: {
    textAlign: "center",
    paddingTop: theme.vs(14),
    paddingBottom: theme.vs(8),
  },
}));
