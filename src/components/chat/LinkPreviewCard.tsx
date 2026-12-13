import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiLinkPreview } from "@/@types";
import { openLink, UIImage, UIPressable, UIText } from "@/ui";

type LinkPreviewCardProps = {
  preview: ApiLinkPreview;
  /** on the student's own purple bubble the accent line is white */
  isMine: boolean;
};

// the first link of a message, previewed under its text as in Telegram: an accent line, the site,
// title and description, then the page's image; a tap opens the page in the in-app browser
export const LinkPreviewCard = ({ preview, isMine }: LinkPreviewCardProps) => {
  const { t } = useTranslation();
  const handlePress = () => openLink(preview.url, t);

  return (
    <UIPressable
      accessibilityRole="link"
      accessibilityLabel={preview.title ?? preview.url}
      onPress={handlePress}
      style={styles.card(isMine)}
    >
      {/* a site that names itself in its title, such as Google Maps, shows it once */}
      {preview.siteName && preview.siteName !== preview.title ? (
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
            // whole, as Telegram shows it: a logo or a square picture is not cut to the 1.91:1 box
            contentFit="contain"
            style={StyleSheet.absoluteFill}
          />
        </View>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // a fixed width fills the text bubble (260 less its 14pt sides), so the bubble grows to hold it; a
  // shrink-wrapped bubble around an aspect-ratio image measured it too short and the card spilled out
  card: (isMine: boolean) => ({
    width: theme.s(232),
    gap: theme.vs(2),
    marginTop: theme.vs(6),
    // room above the time and reactions, whose row reaches 2pt up beside chips
    marginBottom: theme.vs(4),
    paddingLeft: theme.s(8),
    borderLeftWidth: 2,
    borderLeftColor: isMine ? theme.colors.white : theme.colors.purple,
  }),
  // the 1.91:1 of Open Graph images, at the card's width less its accent line
  image: {
    marginTop: theme.vs(4),
    height: theme.s(116),
    borderRadius: theme.vs(8),
    overflow: "hidden",
  },
}));
