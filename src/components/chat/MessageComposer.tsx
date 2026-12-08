import {
  type MenuAction,
  MenuView,
  type NativeActionEvent,
} from "@react-native-menu/menu";
import { getDocumentAsync } from "expo-document-picker";
import { launchImageLibraryAsync } from "expo-image-picker";
import { Control, Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Platform, TextInput, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import type { MessageFormValues, PickedImage } from "@/@types";
import {
  UIPressable,
  Icon,
  UIGlass,
  UIIconButton,
  UISpinner,
  UIText,
  UIBlur,
} from "@/ui";
import { CHAT_FILE_TYPES, MAX_CHAT_PHOTOS, takePhoto } from "@/utils";
import { DraftPhotos } from "./DraftPhotos";

const ThemedTextInput = withUnistyles(TextInput, (theme) => ({
  placeholderTextColor: theme.colors.white60,
  selectionColor: theme.colors.white,
}));

type MessageComposerProps = {
  /** the conversation screen owns the form: the text and the photos picked for it */
  control: Control<MessageFormValues>;
  isSendDisabled: boolean;
  /** a spinner on the send button while the message goes out */
  isSending?: boolean;
  onSendPress: () => void;
  /** the student typed: the others see "typing…" */
  onTyping?: () => void;
  /** the student changed the text or the photos: kept as the chat's draft */
  onDraftChange?: (draft: Partial<MessageFormValues>) => void;
  /** the message being answered: quoted above the field, with a button to drop the reply */
  replyTo?: { name: string; text: string };
  onReplyCancel?: () => void;
  /** the text of the message being edited: shown above the field, with a button to stop editing */
  editing?: string;
  onEditCancel?: () => void;
  /** a message request's first message is text only */
  isAttachHidden?: boolean;
  /** the + menu's Poll */
  onPollPress: () => void;
  /** the + menu's Event; only groups have it */
  onEventPress?: () => void;
};

// the message field under a conversation; picked photos wait in a row above it, full width
export const MessageComposer = ({
  control,
  isSendDisabled,
  isSending,
  onSendPress,
  onTyping,
  onDraftChange,
  replyTo,
  onReplyCancel,
  editing,
  onEditCancel,
  isAttachHidden,
  onPollPress,
  onEventPress,
}: MessageComposerProps) => {
  const { t } = useTranslation();
  // the bar above the field: the message being edited, or the one being answered
  const banner =
    editing !== undefined
      ? {
          icon: "pencil" as const,
          title: t("chat.editing"),
          text: editing,
          cancelLabel: t("chat.editCancel"),
          onCancel: onEditCancel,
        }
      : replyTo
        ? {
            icon: "reply" as const,
            title: t("chat.replyTo", { name: replyTo.name }),
            text: replyTo.text,
            cancelLabel: t("chat.replyCancel"),
            onCancel: onReplyCancel,
          }
        : undefined;

  return (
    <Controller
      control={control}
      name="photos"
      render={({ field }) => {
        const photos = field.value;
        const hasPhotos = photos.length > 0;
        const isAttachDisabled = photos.length >= MAX_CHAT_PHOTOS;
        const changePhotos = (next: PickedImage[]) => {
          field.onChange(next);
          onDraftChange?.({ photos: next });
        };
        const addPhotos = (picked: PickedImage[]) =>
          changePhotos(
            [
              ...photos,
              ...picked.filter(
                ({ uri }) => !photos.some((photo) => photo.uri === uri),
              ),
            ].slice(0, MAX_CHAT_PHOTOS),
          );
        const handleAttachPress = async () => {
          const result = await launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsMultipleSelection: true,
            selectionLimit: MAX_CHAT_PHOTOS - photos.length,
            quality: 0.8,
          });
          if (result.canceled) return;
          addPhotos(
            result.assets.map(({ uri, mimeType, fileSize }) => ({
              uri,
              mimeType,
              fileSize,
            })),
          );
        };
        // a document joins the photos, up to 5 together; its name is shown and kept for the download
        const handleFilePress = async () => {
          const result = await getDocumentAsync({
            type: [...CHAT_FILE_TYPES],
            multiple: true,
            copyToCacheDirectory: true,
          });
          if (result.canceled) return;
          addPhotos(
            result.assets.map(({ uri, name, mimeType, size }) => ({
              uri,
              name,
              mimeType,
              fileSize: size,
            })),
          );
        };
        const handleCameraPress = async () => {
          const photo = await takePhoto();
          if (photo) addPhotos([photo]);
        };
        const handleRemovePhoto = (uri: string) =>
          changePhotos(photos.filter((photo) => photo.uri !== uri));
        // the + menu: photos and files join the message being typed; a poll is a message of its own
        const attachActions: MenuAction[] = [
          {
            id: "photo",
            title: t("chat.photo"),
            attributes: { disabled: isAttachDisabled },
          },
          {
            id: "camera",
            title: t("app.takePhoto"),
            attributes: { disabled: isAttachDisabled },
          },
          {
            id: "file",
            title: t("chat.file"),
            attributes: { disabled: isAttachDisabled },
          },
          { id: "poll", title: t("chat.poll") },
          ...(onEventPress
            ? [{ id: "createEvent", title: t("chat.event") }]
            : []),
        ];
        const handleAttachAction = ({ nativeEvent }: NativeActionEvent) => {
          if (nativeEvent.event === "photo") return handleAttachPress();
          if (nativeEvent.event === "camera") return handleCameraPress();
          if (nativeEvent.event === "file") return handleFilePress();
          if (nativeEvent.event === "poll") return onPollPress();
          if (nativeEvent.event === "createEvent") return onEventPress?.();
        };

        return (
          <View>
            {banner ? (
              <UIBlur intensity={50} tint="dark" style={styles.reply}>
                <Icon
                  name={banner.icon}
                  size={20}
                  uniProps={(theme) => ({ color: theme.colors.lavender })}
                />
                <View style={styles.replyText}>
                  <UIText
                    size="xs"
                    weight="semibold"
                    color="link"
                    numberOfLines={1}
                  >
                    {banner.title}
                  </UIText>
                  <UIText size="xs" color="soft" numberOfLines={1}>
                    {banner.text}
                  </UIText>
                </View>
                <UIPressable
                  accessibilityRole="button"
                  accessibilityLabel={banner.cancelLabel}
                  hitSlop={8}
                  onPress={banner.onCancel}
                >
                  <Icon
                    name="x"
                    size={18}
                    uniProps={(theme) => ({ color: theme.colors.white60 })}
                  />
                </UIPressable>
              </UIBlur>
            ) : null}
            {hasPhotos ? (
              <View style={styles.photos}>
                <DraftPhotos photos={photos} onRemove={handleRemovePhoto} />
              </View>
            ) : null}
            <View style={styles.row}>
              {isAttachHidden ? null : (
                <MenuView
                  actions={attachActions}
                  onPressAction={handleAttachAction}
                >
                  {/* the menu takes the tap; the button only draws it */}
                  <View pointerEvents="none">
                    <UIIconButton
                      size="lg"
                      glass
                      accessibilityRole="button"
                      accessibilityLabel={t("app.attach")}
                    >
                      <Icon
                        name="plus"
                        size={22}
                        uniProps={(theme) => ({ color: theme.colors.white80 })}
                      />
                    </UIIconButton>
                  </View>
                </MenuView>
              )}
              <UIGlass
                // half the 44pt height: a pill on one line, a rounded box (not an oval) once it grows
                radius={22}
                style={styles.field}
              >
                <Controller
                  control={control}
                  name="text"
                  render={({ field: textField }) => {
                    const handleTextChange = (text: string) => {
                      textField.onChange(text);
                      onDraftChange?.({ text });
                      if (text) onTyping?.();
                    };
                    return (
                      <ThemedTextInput
                        ref={textField.ref}
                        allowFontScaling={false}
                        value={textField.value}
                        onChangeText={handleTextChange}
                        onBlur={textField.onBlur}
                        placeholder={t("app.message")}
                        autoCorrect={false}
                        maxLength={2000}
                        multiline
                        style={styles.input(textField.value === "")}
                      />
                    );
                  }}
                />
              </UIGlass>
              <UIPressable
                accessibilityRole="button"
                accessibilityLabel={t("app.send")}
                disabled={isSendDisabled}
                onPress={onSendPress}
                style={styles.send(isSendDisabled)}
              >
                {isSending ? (
                  <UISpinner tone="dark" />
                ) : (
                  <Icon
                    name="arrow-up"
                    size={20}
                    uniProps={(theme) => ({ color: theme.colors.ink })}
                  />
                )}
              </UIPressable>
            </View>
          </View>
        );
      }}
    />
  );
};

const styles = StyleSheet.create((theme) => ({
  // picked photos run edge to edge above the field, past the page's 16pt side padding
  reply: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    marginBottom: theme.vs(8),
    paddingVertical: theme.vs(6),
    paddingHorizontal: theme.s(12),
    borderRadius: theme.vs(12),
    // the blur keeps to the rounded corners
    overflow: "hidden",
    // over the thread, blurred on iOS; Android has no real blur: an opaque fill, so nothing shows through
    backgroundColor:
      Platform.OS === "android" ? theme.colors.surface : theme.colors.surface60,
  },
  replyText: {
    flex: 1,
    gap: theme.vs(1),
  },
  photos: {
    marginHorizontal: -theme.s(16),
    marginBottom: theme.vs(8),
    paddingVertical: theme.vs(10),
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: theme.s(8),
  },
  // grows from one 44pt line up to a few lines
  field: {
    flex: 1,
    minHeight: theme.vs(44),
    maxHeight: theme.vs(120),
    justifyContent: "center",
    paddingHorizontal: theme.s(16),
  },
  // grows with its text up to a few lines. A multiline TextInput cleared from code (after a send
  // resets the form) keeps its old height on iOS, so an empty one is capped at one line. A cap, not a
  // fixed height: the auto height of one line is a point taller, and switching on the first letter
  // moved the composer and the whole thread
  input: (isEmpty: boolean) => ({
    // one line and its paddings, plus room for the font's own leading (the one-line auto height)
    maxHeight: isEmpty ? theme.vs(22) + theme.vs(10) * 2 + 4 : theme.vs(118),
    lineHeight: theme.vs(22),
    paddingTop: theme.vs(10),
    paddingBottom: theme.vs(10),
    color: theme.colors.white,
    fontFamily: theme.fonts.Geist,
    fontSize: theme.vs(16),
  }),
  send: (isDisabled: boolean) => ({
    width: theme.vs(44),
    height: theme.vs(44),
    borderRadius: theme.vs(22),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: isDisabled
      ? theme.colors.whiteDisabled
      : theme.colors.white,
  }),
}));
