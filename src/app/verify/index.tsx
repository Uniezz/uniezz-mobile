import { type BottomSheetModal } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { AuthPage, RowPicker } from "@/components";
import { StudentIdCard, VerificationDeclinedSheet } from "@/components/verify";
import {
  useMyProfile,
  useMyVerification,
  useStartUsosVerification,
  useUniversities,
} from "@/hooks";
import {
  Icon,
  UIButton,
  UIFadeScrollView,
  UIPressable,
  UISpinner,
  UIText,
  UIUniversityLogo,
} from "@/ui";
import { UNIVERSITY_SHORT_NAMES, VERIFICATION_DECLINE_REASONS } from "@/utils";

// "Verify you are a student": through the university (USOS or an email code), as the login does, or a photo
// of the student ID for a moderator. DOCUMENT universities have only the photo
export default function VerifyScreen() {
  const { t } = useTranslation();
  const { data: profile } = useMyProfile();
  const { data: verification, isPending: isVerificationPending } =
    useMyVerification();
  const { data: universities = [], isPending } = useUniversities();
  const { mutate: startUsos, isPending: isOpeningUsos } =
    useStartUsosVerification();
  // the account's university until the student picks another
  const [selectedId, setSelectedId] = useState<string>();
  const universityId = selectedId ?? profile?.universityId;
  const selected = universities.findIndex(({ id }) => id === universityId);
  const university = universities[selected];
  const isUnderReview = verification?.status === "pending";
  const declineKey =
    verification?.status === "declined" && verification.reason
      ? VERIFICATION_DECLINE_REASONS[verification.reason]
      : undefined;

  const items = universities.map(({ id, name }) => ({
    leading: <UIUniversityLogo id={id} size="sm" />,
    topText: UNIVERSITY_SHORT_NAMES[id] ?? name,
    bottomText: UNIVERSITY_SHORT_NAMES[id] ? name : undefined,
  }));

  const declinedSheetRef = useRef<BottomSheetModal>(null);

  const handleBackPress = () => router.back();
  const handleUniversityPress = (index: number) =>
    setSelectedId(universities[index]?.id);
  const handleUniversityVerifyPress = () => {
    if (!university) return;
    if (university.authMethod === "USOS") return startUsos(university.id);
    router.push({
      pathname: "/verify/otp",
      params: { university: university.id },
    });
  };
  const handlePhotoPress = () => router.push("/verify/photo");
  const handleDeclinedPress = () => declinedSheetRef.current?.present();
  const handleDeclinedPhotoPress = () => {
    declinedSheetRef.current?.dismiss();
    handlePhotoPress();
  };

  // a request already sent shows its review, never the picker for a moment first
  if (isVerificationPending) {
    return (
      <AuthPage
        topText={t("verify.title")}
        bottomText={t("verify.subtitle")}
        // centred in the free space, not at the bottom among the buttons
        illustration={<UISpinner />}
      />
    );
  }

  if (profile?.verified || isUnderReview) {
    return (
      <AuthPage
        topText={t(
          profile?.verified ? "verify.doneTitle" : "verify.reviewTitle",
        )}
        bottomText={t(
          profile?.verified ? "verify.doneText" : "verify.reviewText",
        )}
        illustration={isUnderReview ? <StudentIdCard side="front" /> : null}
      >
        <UIButton size="rg" radius="sm" onPress={handleBackPress}>
          <UIText weight="semibold" size="md" color="black">
            {t("app.back")}
          </UIText>
        </UIButton>
      </AuthPage>
    );
  }

  return (
    <AuthPage topText={t("verify.title")} bottomText={t("verify.subtitle")}>
      {declineKey ? (
        // one small line; the reason and the moderator's note open in a sheet
        <UIPressable
          accessibilityRole="button"
          onPress={handleDeclinedPress}
          hitSlop={8}
          style={styles.declined}
        >
          <Icon
            name="info"
            size={16}
            uniProps={(theme) => ({ color: theme.colors.red })}
          />
          <UIText size="sm" color="error" style={styles.declinedText}>
            {t("verify.declined")}
          </UIText>
        </UIPressable>
      ) : null}
      {isPending ? (
        <UIText color="gray">{t("auth.loadingUniversities")}</UIText>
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
      {university && university.authMethod !== "DOCUMENT" ? (
        <UIButton
          size="rg"
          radius="sm"
          onPress={handleUniversityVerifyPress}
          loading={isOpeningUsos}
          style={styles.button}
        >
          <Icon
            name="shield-check"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.ink })}
          />
          <UIText weight="semibold" size="md" color="black">
            {t("auth.continueWith", {
              method:
                university.authMethod === "OTP"
                  ? t("auth.emailCode")
                  : university.authMethod,
            })}
          </UIText>
        </UIButton>
      ) : null}
      <UIButton
        type="secondary"
        size="rg"
        radius="sm"
        onPress={handlePhotoPress}
        disabled={isOpeningUsos}
        style={styles.button}
      >
        <Icon
          name="camera"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.white })}
        />
        <UIText weight="semibold" size="md">
          {t("verify.photoStart")}
        </UIText>
      </UIButton>
      {/* a text-sized link under the buttons, so the page keeps no empty band at the bottom */}
      <UIButton
        type="ghost"
        radius="sm"
        onPress={handleBackPress}
        style={styles.backButton}
      >
        <Icon
          name="arrow-left"
          size={18}
          uniProps={(theme) => ({ color: theme.colors.white60 })}
        />
        <UIText weight="semibold" color="secondary">
          {t("app.back")}
        </UIText>
      </UIButton>
      {declineKey ? (
        <VerificationDeclinedSheet
          ref={declinedSheetRef}
          reason={t(declineKey)}
          note={verification?.note}
          onPhotoPress={handleDeclinedPhotoPress}
        />
      ) : null}
    </AuthPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: {
    flexGrow: 0,
    flexShrink: 1,
    marginBottom: theme.vs(16),
  },
  button: {
    flexDirection: "row",
    gap: theme.s(8),
    marginBottom: theme.vs(10),
  },
  backButton: {
    flexDirection: "row",
    gap: theme.s(8),
  },
  declined: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: theme.s(6),
    marginBottom: theme.vs(12),
  },
  declinedText: {
    textDecorationLine: "underline",
  },
  note: {
    textAlign: "center",
    paddingBottom: theme.vs(8),
  },
}));
