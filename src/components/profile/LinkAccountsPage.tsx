import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { DrawnIcon } from "@/components/auth/DrawnIcon";
import { useLinkAccount, useMyLinkedLogins } from "@/hooks";
import { UIButton, UIText } from "@/ui";
import {
  APPLE_ICON,
  GOOGLE_ICON,
  isAppleSignInAvailable,
  isGoogleSignInConfigured,
} from "@/utils";

// Apple and Google, to log in with later, on the login screen's buttons: a page of the settings sheet
export const LinkAccountsPage = () => {
  const { t } = useTranslation();
  const { data: logins } = useMyLinkedLogins();
  const { mutate: linkGoogle, isPending: isLinkingGoogle } =
    useLinkAccount("google");
  const { mutate: linkApple, isPending: isLinkingApple } =
    useLinkAccount("apple");
  const handleApplePress = () => linkApple();
  const handleGooglePress = () => linkGoogle();

  return (
    <View style={styles.page}>
      {isAppleSignInAvailable ? (
        <UIButton
          type="secondary"
          size="rg"
          radius="sm"
          loading={isLinkingApple}
          disabled={logins?.apple}
          onPress={handleApplePress}
          style={styles.button}
        >
          <DrawnIcon
            icon={APPLE_ICON}
            uniProps={(theme) => ({ color: theme.colors.white })}
          />
          <UIText weight="semibold" size="md">
            {t(logins?.apple ? "auth.linked_apple" : "auth.linkApple")}
          </UIText>
        </UIButton>
      ) : null}
      {isGoogleSignInConfigured ? (
        <UIButton
          type="secondary"
          size="rg"
          radius="sm"
          loading={isLinkingGoogle}
          disabled={logins?.google}
          onPress={handleGooglePress}
          style={styles.button}
        >
          <DrawnIcon icon={GOOGLE_ICON} />
          <UIText weight="semibold" size="md">
            {t(logins?.google ? "auth.linked_google" : "auth.linkGoogle")}
          </UIText>
        </UIButton>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.vs(10),
  },
  // the login screen's social button: see-through with a brighter outline
  button: {
    flexDirection: "row",
    gap: theme.s(10),
    backgroundColor: "transparent",
    borderColor: theme.colors.white20,
  },
}));
