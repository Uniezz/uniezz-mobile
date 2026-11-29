import * as WebBrowser from "expo-web-browser";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiLinkPreview } from "@/@types";
import { UIImage, UIPressable, UIText } from "@/ui";

type LinkPreviewCardProps = {
  preview: ApiLinkPreview;
  /** on the student's own blue bubble the accent line is white */
  isMine: boolean;
};

// the first link of a message, previewed under its text as in Telegram: an accent line, the site,
// title and description, then the page's image; a tap opens the page in the in-app browser
export const LinkPreviewCard = ({ preview, isMine }: LinkPreviewCardProps) => {
  const { t } = useTranslation();
  const handlePress = async () => {
    try {
      await WebBrowser.openBrowserAsync(preview.url);
    } catch {
      toast.error(t("apiState.error"));
    }
  };

  return (
    <UIPressable
      accessibilityRole="link"
      accessibilityLabel={preview.title ?? preview.url}
      onPress={handlePress}
      style={styles.card(isMine)}
    >
      {preview.siteName ? (
        <UIText size="xs" weight="semibold" numberOfLines={1}>
          {preview.siteName}
        </UIText>
      ) : null}
      {preview.title ? (
        <UIText size="sm" weight="semibold" numberOfLines={2}>
          {preview.title}
        </UIText>
      ) : null}
      {preview.description ? (
        <UIText size="xs" color="soft" numberOfLines={3}>
          {preview.description}
        </UIText>
      ) : null}
      {preview.imageUrl ? (
        <View style={styles.image}>
          <UIImage
            // presigned like attachments: the page link keeps the cached image across fresh links, and an
            // expired one loads again with the thread's next fetch
            source={{ uri: preview.imageUrl, cacheKey: preview.url }}
            fallback={undefined}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        </View>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: (isMine: boolean) => ({
    gap: theme.vs(2),
    marginTop: theme.vs(6),
    paddingLeft: theme.s(8),
    borderLeftWidth: 2,
    borderLeftColor: isMine ? theme.colors.white : theme.colors.blue,
  }),
  image: {
    marginTop: theme.vs(4),
    aspectRatio: 1.91,
    borderRadius: theme.vs(8),
    overflow: "hidden",
  },
}));
