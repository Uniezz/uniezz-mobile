import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { LoginMethod } from "@/@types";
import { AuthPage, AuthTerms, RowPicker } from "@/components";
import { useSocialSignIn, useUniversities, useUsosSignIn } from "@/hooks";
import {
  Icon,
  UIButton,
  UIFadeScrollView,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import { isAppleSignInAvailable, UNIVERSITY_SHORT_NAMES } from "@/utils";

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
  const universities = allUniversities;
  const selectedUniversity = universities[selected];
  const items = universities.map(({ id, name }) => ({
    leading: <UIUniversityLogo id={id} size="sm" />,
    topText: UNIVERSITY_SHORT_NAMES[id] ?? name,
    bottomText: UNIVERSITY_SHORT_NAMES[id] ? name : undefined,
  }));

  // DOCUMENT universities have neither USOS nor a student email: only Google and Apple reach them, so here
  // a tap says so instead of picking one
  const handleUniversityPress = (index: number) => {
    const university = universities[index];
    if (!isSocial && university?.authMethod === "DOCUMENT") {
      return toast.error(
        // Apple sign-in is offered only on iOS
        t(
          isAppleSignInAvailable
            ? "auth.documentUniversity"
            : "auth.documentUniversityGoogle",
          {
            university:
              UNIVERSITY_SHORT_NAMES[university.id] ?? university.name,
          },
        ),
        { id: "document-university" },
      );
    }
    setSelected(index);
  };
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
            onItemPress={handleUniversityPress}
            items={items}
            selectedItem={selected}
          />
        </UIFadeScrollView>
      )}
      <Animated.View entering={FadeInDown.duration(380).delay(200)}>
        <UIButton
          onPress={handleContinuePress}
          disabled={!selectedUniversity}
          loading={isOpeningUsos || isSocialSigningIn}
          style={styles.continueButton}
          size="rg"
          radius="sm"
        >
          <UIText weight="semibold" size="md" color="black">
            {t("auth.continue")}
          </UIText>
        </UIButton>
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
