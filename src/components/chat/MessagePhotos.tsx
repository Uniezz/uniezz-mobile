import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatMessage } from "@/@types";
import { UIImage, UIPressable, UISpinner } from "@/ui";
import { CHAT_ALBUM_ROWS, CHAT_BUBBLE_WIDTH, previewImages } from "@/utils";

type MessagePhotosProps = {
  attachments: NonNullable<ApiChatMessage["attachments"]>;
  /** a photo failed to load, e.g. because its link expired */
  onError: () => void;
  /** the message is still going out: each photo shows a spinner */
  isUploading?: boolean;
};

// a message's photos as one album; a tap opens them full screen from that photo
export const MessagePhotos = ({
  attachments,
  onError,
  isUploading,
}: MessagePhotosProps) => {
  const { t } = useTranslation();
  const urls = attachments.map(({ url }) => url);
  const rows = CHAT_ALBUM_ROWS[urls.length] ?? [urls.length];
  // where each row's photos start in `urls`
  const starts = rows.map((_, index) =>
    rows.slice(0, index).reduce((sum, size) => sum + size, 0),
  );

  return (
    <View style={styles.album}>
      {rows.map((size, rowIndex) => {
        const start = starts[rowIndex] ?? 0;
        return (
          <View key={rowIndex} style={styles.row(size)}>
            {attachments
              .slice(start, start + size)
              .map(({ mediaId, url }, offset) => (
                <UIPressable
                  key={mediaId}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={t("app.openImage")}
                  onPress={() => previewImages(urls, start + offset)}
                  style={styles.photo}
                >
                  <UIImage
                    // the link is presigned and changes on every fetch; the media id keeps the cached photo
                    source={{ uri: url, cacheKey: mediaId }}
                    recyclingKey={mediaId}
                    fallback={undefined}
                    contentFit="cover"
                    onError={onError}
                    style={StyleSheet.absoluteFill}
                  />
                  {isUploading ? <UISpinner cover /> : null}
                </UIPressable>
              ))}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  // as wide as the widest text bubble less its 3pt frame on both sides, thin gaps between photos as
  // in Telegram
  album: {
    width: rt.screen.width * CHAT_BUBBLE_WIDTH - theme.s(6),
    gap: theme.s(2),
    borderRadius: theme.vs(13),
    overflow: "hidden",
  },
  // a lone photo stands tall; more photos per row make the row shorter
  row: (size: number) => ({
    flexDirection: "row",
    gap: theme.s(2),
    height: theme.s(size === 1 ? 220 : size === 2 ? 140 : 100),
  }),
  photo: {
    flex: 1,
    backgroundColor: theme.colors.surface60,
  },
}));
