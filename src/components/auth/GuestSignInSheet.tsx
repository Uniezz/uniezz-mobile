import { BottomSheetView } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { guestSheetRef, useGuestSheetStore } from "@/store";
import { UIBottomSheet, UIButton, UIText } from "@/ui";

// a guest's sheet where a student's action would be: why to sign in, and the button that opens the sign-in
// screen; for an unverified student, why to verify and the button to the verification. Mounted once at the
// root; showGuestSheet and showVerifySheet open it
export const GuestSignInSheet = () => {
  const { t } = useTranslation();
  const reasonKey = useGuestSheetStore((state) => state.reasonKey);
  const isVerify = useGuestSheetStore((state) => state.mode === "verify");
  const handleSignInPress = () => {
    guestSheetRef.current?.dismiss();
    router.push(isVerify ? "/verify" : "/(auth)");
  };
  const handleLaterPress = () => guestSheetRef.current?.dismiss();

  return (
    <UIBottomSheet ref={guestSheetRef}>
      <BottomSheetView style={styles.content}>
        <View style={styles.text}>
          <UIText size="xl" weight="bold" style={styles.center}>
            {t(isVerify ? "verify.sheetTitle" : "guest.signInTitle")}
          </UIText>
          <UIText color="secondary" style={styles.center}>
            {reasonKey ? t(reasonKey) : null}
          </UIText>
        </View>
        <View style={styles.actions}>
          <UIButton
            type="ghost"
            size="rg"
            radius="sm"
            accessibilityRole="button"
            onPress={handleLaterPress}
            style={styles.later}
          >
            <UIText size="md" weight="semibold">
              {t("guest.later")}
            </UIText>
          </UIButton>
          <UIButton
            size="rg"
            radius="sm"
            accessibilityRole="button"
            onPress={handleSignInPress}
            style={styles.signIn}
          >
            <UIText size="md" weight="semibold" color="black">
              {t(isVerify ? "verify.verify" : "guest.signIn")}
            </UIText>
          </UIButton>
        </View>
      </BottomSheetView>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    alignItems: "center",
    gap: theme.vs(16),
    paddingTop: theme.vs(8),
    paddingHorizontal: theme.s(20),
    paddingBottom: rt.insets.bottom + theme.vs(8),
  },
  text: {
    gap: theme.vs(6),
  },
  center: {
    textAlign: "center",
  },
  // Not now a third of the row on the left, Sign in the rest
  actions: {
    alignSelf: "stretch",
    flexDirection: "row",
    gap: theme.s(8),
  },
  // UIButton fills its row by default; flex splits the row instead
  later: {
    flex: 1,
    width: "auto",
  },
  signIn: {
    flex: 2,
    width: "auto",
  },
}));
