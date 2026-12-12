import * as WebBrowser from "expo-web-browser";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { toast } from "sonner-native";
import { chatLinkLabel, externalLinkHost } from "@/utils";
import { UIAlert } from "./UIAlert";
import { UIText } from "./UIText";

type UILinkProps = UnistylesVariants<typeof styles> & {
  link: string;
};

// opens a link in the in-app browser; a site other than uniezz.pl asks first, showing where the link really leads
export const openLink = (link: string, t: TFunction) => {
  const open = async () => {
    try {
      await WebBrowser.openBrowserAsync(link);
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  let host: string | undefined;
  try {
    host = externalLinkHost(link);
  } catch {
    return toast.error(t("apiState.error"));
  }
  if (!host) return open();
  UIAlert.show(host, `${link}\n\n${t("links.leaveMessage")}`, [
    { text: t("postComposer.cancel"), style: "cancel" },
    { text: t("links.open"), onPress: open },
  ]);
};

// one link inside UILinkText, not used on its own: a short label of its host and path, underlined; a tap opens the whole link in
// the in-app browser
export const UILink = ({ link, tone = "link" }: UILinkProps) => {
  const { t } = useTranslation();
  styles.useVariants({ tone });
  const handlePress = () => openLink(link, t);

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
