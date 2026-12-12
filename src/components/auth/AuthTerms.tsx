import * as WebBrowser from "expo-web-browser";
import { Trans, useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import { UIText } from "@/ui";
import { PRIVACY_POLICY_URL, TERMS_URL } from "@/utils";

// "By continuing, you accept the Terms and the Privacy Policy" under a sign-in step, both linked; they open
// in the in-app browser, so closing it comes back to the same step
export const AuthTerms = () => {
  const { t } = useTranslation();
  const openPage = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  const handleTermsPress = () => openPage(TERMS_URL);
  const handlePrivacyPress = () => openPage(PRIVACY_POLICY_URL);

  return (
    <UIText size="sm" color="secondary" style={styles.text}>
      <Trans
        i18nKey="auth.terms"
        components={{
          terms: (
            <UIText
              size="sm"
              accessibilityRole="link"
              onPress={handleTermsPress}
              style={styles.link}
            >
              {/* Trans puts the translated link text here */}
              {null}
            </UIText>
          ),
          privacy: (
            <UIText
              size="sm"
              accessibilityRole="link"
              onPress={handlePrivacyPress}
              style={styles.link}
            >
              {/* Trans puts the translated link text here */}
              {null}
            </UIText>
          ),
        }}
      />
    </UIText>
  );
};

const styles = StyleSheet.create((theme) => ({
  text: {
    textAlign: "center",
    paddingTop: theme.vs(12),
    paddingBottom: theme.vs(8),
  },
  link: {
    color: theme.colors.lavender,
    textDecorationLine: "underline",
  },
}));
