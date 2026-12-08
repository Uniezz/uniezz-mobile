import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiChatAttachment } from "@/@types";
import { useOpenChatFile } from "@/hooks";
import { UIPressable, UISpinner, UIText } from "@/ui";
import { CHAT_BUBBLE_WIDTH, fileExtension, formatFileSize } from "@/utils";

type MessageFilesProps = {
  messageId: string;
  files: ApiChatAttachment[];
  isMine: boolean;
  /** the message is still going out: each file shows a spinner and does not open yet */
  isUploading?: boolean;
};

// a message's files, one row each, as in Telegram: the extension, the name and the size.
// A tap opens the file in the system preview, apart from the photos' album
export const MessageFiles = ({
  messageId,
  files,
  isMine,
  isUploading,
}: MessageFilesProps) => {
  const { t, i18n } = useTranslation();
  const { openFile, openingId } = useOpenChatFile();

  return (
    <View style={styles.list}>
      {files.map((file) => {
        const isBusy = isUploading || openingId === file.mediaId;
        const name = file.fileName ?? t("chat.file");
        const size = formatFileSize(file.size, i18n.resolvedLanguage ?? "en");
        const handlePress = () => openFile(messageId, file);
        return (
          <UIPressable
            key={file.mediaId}
            accessibilityRole="button"
            accessibilityLabel={`${name}, ${size}`}
            accessibilityState={{ busy: isBusy }}
            disabled={isBusy}
            onPress={handlePress}
            style={styles.row}
          >
            <View style={styles.badge(isMine)}>
              {isBusy ? (
                <UISpinner />
              ) : (
                <UIText size="xs" weight="bold" numberOfLines={1}>
                  {fileExtension(file.fileName) || "?"}
                </UIText>
              )}
            </View>
            <View style={styles.text}>
              <UIText weight="semibold" numberOfLines={2}>
                {name}
              </UIText>
              <UIText size="xs" color="soft">
                {size}
              </UIText>
            </View>
          </UIPressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  // as wide as an album: the widest bubble less its 3pt frame on both sides
  list: {
    width: rt.screen.width * CHAT_BUBBLE_WIDTH - theme.s(6),
    gap: theme.vs(10),
    paddingTop: theme.vs(10),
    paddingHorizontal: theme.s(11),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
  },
  // the extension stands where a preview would; lighter on your own purple bubble
  badge: (mine: boolean) => ({
    width: theme.vs(44),
    height: theme.vs(44),
    borderRadius: theme.vs(10),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: mine ? theme.colors.white20 : theme.colors.surface60,
  }),
  text: {
    flex: 1,
    gap: theme.vs(2),
  },
}));
