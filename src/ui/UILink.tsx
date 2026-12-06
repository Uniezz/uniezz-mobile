import * as WebBrowser from "expo-web-browser";
import { useTranslation } from "react-i18next";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { toast } from "sonner-native";
import { chatLinkLabel } from "@/utils";
import { UIText } from "./UIText";

type UILinkProps = UnistylesVariants<typeof styles> & {
  link: string;
};

// one link inside UILinkText, not used on its own: a short label of its host and path, underlined; a tap opens the whole link in
// the in-app browser
export const UILink = ({ link, tone = "link" }: UILinkProps) => {
  const { t } = useTranslation();
  styles.useVariants({ tone });
  const handlePress = async () => {
    try {
      await WebBrowser.openBrowserAsync(link);
    } catch {
      toast.error(t("apiState.error"));
    }
  };

  return (
    <UIText
      accessibilityRole="link"
      accessibilityHint={link}
      onPress={handlePress}
      style={styles.link}
    >
      {chatLinkLabel(link)}
    </UIText>
  );
};

const styles = StyleSheet.create((theme) => ({
  link: {
    textDecorationLine: "underline",
    variants: {
      tone: {
        link: { color: theme.colors.lavender },
        // on the student's own purple chat bubble
        inverse: { color: theme.colors.white },
      },
    },
  },
}));
