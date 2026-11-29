import * as WebBrowser from "expo-web-browser";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import { UIText } from "@/ui";
import { chatLinkLabel } from "@/utils";

type MessageLinkProps = {
  link: string;
  /** on the student's own blue bubble the link is white */
  isMine: boolean;
};

// a link inside a message's text: a short label of its host and path, underlined; a tap opens the
// whole link in the in-app browser
export const MessageLink = ({ link, isMine }: MessageLinkProps) => {
  const { t } = useTranslation();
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
      style={styles.link(isMine)}
    >
      {chatLinkLabel(link)}
    </UIText>
  );
};

const styles = StyleSheet.create((theme) => ({
  link: (isMine: boolean) => ({
    color: isMine ? theme.colors.white : theme.colors.sky,
    textDecorationLine: "underline",
  }),
}));
