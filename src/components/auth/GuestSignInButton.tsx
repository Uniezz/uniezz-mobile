import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { UIButton, UIText } from "@/ui";

// a guest's header shows this instead of their avatar: it opens the sign-in screen
export const GuestSignInButton = () => {
  const { t } = useTranslation();
  const handlePress = () => router.push("/(auth)");

  return (
    <UIButton
      size="sm"
      radius="sm"
      accessibilityRole="button"
      onPress={handlePress}
      style={styles.button}
    >
      <UIText size="sm" weight="semibold" color="black">
        {t("guest.signIn")}
      </UIText>
    </UIButton>
  );
};

const styles = StyleSheet.create((theme) => ({
  // UIButton fills its row by default; here it sits beside the title in the header
  button: {
    width: "auto",
    paddingHorizontal: theme.s(12),
  },
}));
