import { getDocumentAsync } from "expo-document-picker";
import { launchImageLibraryAsync } from "expo-image-picker";
import { type ComponentProps, useState } from "react";
import { Control, Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { LayoutChangeEvent, TextInput, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { toast } from "sonner-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import type { MessageFormValues, PickedImage } from "@/@types";
import {
  UICharCounter,
  UIPressable,
  Icon,
  UIGlass,
  UISpinner,
  UIText,
} from "@/ui";
import {
  CHAT_FILE_TYPES,
  CHAT_TRAY_TIMING,
  MAX_CHAT_PHOTOS,
  mergeChatPhotos,
  NATIVE_MAX_LENGTH_FACTOR,
  takePhoto,
} from "@/utils";
import { DraftPhotos } from "./DraftPhotos";

const ThemedTextInput = withUnistyles(TextInput, (theme) => ({
  placeholderTextColor: theme.colors.white60,
  selectionColor: theme.colors.white,
}));

// one action of the strip over the capsule
type TrayAction = {
  id: string;
  icon: ComponentProps<typeof Icon>["name"];
  label: string;
  color: "lavender" | "red" | "amber" | "green";
  isDisabled?: boolean;
  /** a picker or a sheet: the tile spins until it is open */
  onPress: () => void | Promise<void>;
};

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
  /** the tray's Poll */
  onPollPress: () => void | Promise<void>;
  /** the tray's Event; only groups have it */
  onEventPress?: () => void | Promise<void>;
  /** written here, read by the thread: how far the open tray lifts the composer, frame by frame */
  trayHeight: SharedValue<number>;
};

// the message field under a conversation: one capsule holding +, the text and send, with the quote and
// the picked photos inside it above the text. + opens a tray of labelled actions in place of the keyboard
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
  trayHeight,
}: MessageComposerProps) => {
  const { t } = useTranslation();
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const isTrayShown = isTrayOpen && !isAttachHidden;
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
  // the strip rises over the capsule, out of the layout, so the composer keeps its height; the
  // thread and the "latest" button move up by trayHeight instead, frame by frame
  const stripHeight = useSharedValue(0);
  const toggleTray = (isOpen: boolean) => {
    trayHeight.set(
      withTiming(isOpen ? stripHeight.get() : 0, CHAT_TRAY_TIMING),
    );
    setIsTrayOpen(isOpen);
  };
  const trayStyle = useAnimatedStyle(() => ({ height: trayHeight.value }));
  // the bar folds as the photos' row does (DraftPhotos): the thread's scroll after a send waits for the
  // composer to shrink back, and a bar gone in one frame lost that scroll to the keyboard library's shift
  const isBannerShown = banner !== undefined;
  const bannerHeight = useSharedValue(0);
  const bannerStyle = useAnimatedStyle(() => {
    if (!bannerHeight.value) return isBannerShown ? {} : { height: 0 };
    return {
      height: withTiming(
        isBannerShown ? bannerHeight.value : 0,
        CHAT_TRAY_TIMING,
      ),
    };
  });
  const handleBannerLayout = (event: LayoutChangeEvent) =>
    bannerHeight.set(event.nativeEvent.layout.height);
  // one glass behind the strip and the capsule: its top edge rises with the strip, so the two are one
  // shape that grows upwards instead of two pieces
  const glassStyle = useAnimatedStyle(() => ({ top: -trayHeight.value }));
  const [openingId, setOpeningId] = useState<string | null>(null);
  const handleActionPress = async (action: TrayAction) => {
    setOpeningId(action.id);
    try {
      await action.onPress();
    } finally {
      setOpeningId(null);
    }
  };
  const handleSendPress = () => {
    if (isTrayOpen) toggleTray(false);
    onSendPress();
  };
  const handleStripLayout = (event: LayoutChangeEvent) => {
    stripHeight.set(event.nativeEvent.layout.height);
  };
  const handleTrayPress = () => toggleTray(!isTrayOpen);

  return (
    <Controller
      control={control}
      name="photos"
      render={({ field }) => {
        const photos = field.value;
        const isAttachDisabled = photos.length >= MAX_CHAT_PHOTOS;
        const changePhotos = (next: PickedImage[]) => {
          field.onChange(next);
          onDraftChange?.({ photos: next });
        };
        const addPhotos = (picked: PickedImage[]) =>
          changePhotos(mergeChatPhotos(photos, picked));
        const handleGalleryPress = async () => {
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
          // the system picker has no limit: the files past it are dropped, so say why
          if (result.assets.length > MAX_CHAT_PHOTOS - photos.length)
            toast.error(t("chat.attachmentsLimit", { limit: MAX_CHAT_PHOTOS }));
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
        // photos and files join the message being typed; a poll or an event is a message of its own
        const trayActions: TrayAction[] = [
          {
            id: "gallery",
            icon: "image",
            label: t("chat.photo"),
            color: "lavender",
            isDisabled: isAttachDisabled,
            onPress: handleGalleryPress,
          },
          {
            id: "camera",
            icon: "camera",
            label: t("app.takePhoto"),
            color: "lavender",
            isDisabled: isAttachDisabled,
            onPress: handleCameraPress,
          },
          {
            id: "file",
            icon: "file-check",
            label: t("chat.file"),
            color: "red",
            isDisabled: isAttachDisabled,
            onPress: handleFilePress,
          },
          {
            id: "poll",
            icon: "clipboard-list",
            label: t("chat.poll"),
            color: "amber",
            onPress: onPollPress,
          },
          ...(onEventPress
            ? [
                {
                  id: "event",
                  icon: "calendar",
                  label: t("chat.event"),
                  color: "green",
                  onPress: onEventPress,
                } satisfies TrayAction,
              ]
            : []),
        ];

        return (
          <View>
            <Animated.View
              pointerEvents="none"
              style={[styles.glass, glassStyle]}
            >
              <UIGlass style={styles.glassFill} />
            </Animated.View>
            {isAttachHidden ? null : (
              <Animated.View
                style={[styles.trayBox, trayStyle]}
                // closed or closing: the actions are out of reach
                pointerEvents={isTrayShown ? "auto" : "none"}
                accessibilityElementsHidden={!isTrayShown}
                importantForAccessibility={
                  isTrayShown ? "auto" : "no-hide-descendants"
                }
              >
                <View style={styles.tray} onLayout={handleStripLayout}>
                  {trayActions.map((action) => (
                    <UIPressable
                      key={action.id}
                      accessibilityRole="button"
                      accessibilityLabel={action.label}
                      accessibilityState={{ busy: openingId === action.id }}
                      disabled={action.isDisabled || openingId !== null}
                      // the strip stays open: another photo or file can follow
                      onPress={() => handleActionPress(action)}
                      style={styles.tile(Boolean(action.isDisabled))}
                    >
                      <View style={styles.tileIcon}>
                        <Icon
                          name={action.icon}
                          size={20}
                          uniProps={(theme) => ({
                            color: theme.colors[action.color],
                          })}
                        />
                        {openingId === action.id ? <UISpinner cover /> : null}
                      </View>
                    </UIPressable>
                  ))}
                </View>
              </Animated.View>
            )}
            <View style={styles.capsule}>
              <Animated.View style={[styles.banner, bannerStyle]}>
                {banner ? (
                  <View onLayout={handleBannerLayout} style={styles.bannerRow}>
                    <View style={styles.reply}>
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
                          uniProps={(theme) => ({
                            color: theme.colors.white60,
                          })}
                        />
                      </UIPressable>
                    </View>
                  </View>
                ) : null}
              </Animated.View>
              <DraftPhotos photos={photos} onRemove={handleRemovePhoto} />
              <View style={styles.row}>
                {isAttachHidden ? null : (
                  <UIPressable
                    accessibilityRole="button"
                    accessibilityLabel={t("app.attach")}
                    accessibilityState={{ expanded: isTrayShown }}
                    hitSlop={5}
                    onPress={handleTrayPress}
                    style={styles.attach(isTrayShown)}
                  >
                    <Icon
                      name={isTrayShown ? "x" : "plus"}
                      size={22}
                      uniProps={(theme) => ({
                        color: isTrayShown
                          ? theme.colors.white
                          : theme.colors.white60,
                      })}
                    />
                  </UIPressable>
                )}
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
                      <>
                        {/* iOS keeps a multiline field's height when its text is set from code: a new field
                            when an edit starts or ends fits the text, and focuses itself for the edit */}
                        <ThemedTextInput
                          key={
                            editing === undefined
                              ? "message"
                              : `edit:${editing}`
                          }
                          autoFocus={editing !== undefined}
                          ref={textField.ref}
                          allowFontScaling={false}
                          value={textField.value}
                          onChangeText={handleTextChange}
                          onBlur={textField.onBlur}
                          placeholder={t("app.message")}
                          autoCorrect={false}
                          maxLength={2000 * NATIVE_MAX_LENGTH_FACTOR}
                          multiline
                          style={styles.input(
                            textField.value === "",
                            Boolean(isAttachHidden),
                          )}
                        />
                        {/* a composer shows the count only near the limit, not on every message */}
                        <View style={styles.counter}>
                          <UICharCounter
                            value={textField.value}
                            max={2000}
                            isQuiet
                          />
                        </View>
                      </>
                    );
                  }}
                />
                <UIPressable
                  accessibilityRole="button"
                  accessibilityLabel={t("app.send")}
                  disabled={isSendDisabled}
                  hitSlop={5}
                  onPress={handleSendPress}
                  style={styles.send(isSendDisabled && !isSending)}
                >
                  {isSending ? (
                    <UISpinner />
                  ) : (
                    <Icon
                      name="arrow-up"
                      size={18}
                      uniProps={(theme) => ({
                        color: isSendDisabled
                          ? theme.colors.white40
                          : theme.colors.white,
                      })}
                    />
                  )}
                </UIPressable>
              </View>
            </View>
          </View>
        );
      }}
    />
  );
};

const styles = StyleSheet.create((theme) => ({
  // the quote or the edited message, at the top of the capsule
  // next to the send button, level with the last line, only near the limit
  counter: {
    alignSelf: "flex-end",
    paddingBottom: theme.vs(14),
  },
  banner: {
    overflow: "hidden",
  },
  // the gap above the bar sits inside the measured row, so the fold takes it too
  bannerRow: {
    paddingTop: theme.vs(5),
  },
  reply: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    marginHorizontal: theme.vs(5),
    paddingVertical: theme.vs(6),
    paddingHorizontal: theme.s(10),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.white5,
  },
  replyText: {
    flex: 1,
    gap: theme.vs(1),
  },
  // 34pt buttons and 4pt of padding keep the one-line capsule at 44pt
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: theme.s(4),
    padding: theme.vs(4),
  },
  attach: (isOpen: boolean) => ({
    width: theme.vs(34),
    height: theme.vs(34),
    borderRadius: theme.vs(17),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: isOpen ? theme.colors.white12 : undefined,
  }),
  // grows with its text up to about 10 lines. A multiline TextInput cleared from code (after a send
  // resets the form) keeps its old height on iOS, so an empty one is capped at one line. A cap, not a
  // fixed height: the auto height of one line is a point taller, and switching on the first letter
  // moved the composer and the whole thread
  input: (isEmpty: boolean, isAlone: boolean) => ({
    flex: 1,
    // one line and its paddings, plus room for the font's own leading (the one-line auto height)
    maxHeight: isEmpty ? theme.vs(22) + theme.vs(6) * 2 + 4 : theme.vs(236),
    lineHeight: theme.vs(22),
    paddingTop: theme.vs(6),
    paddingBottom: theme.vs(6),
    paddingHorizontal: theme.s(isAlone ? 12 : 4),
    color: theme.colors.white,
    fontFamily: theme.fonts.Geist,
    fontSize: theme.vs(16),
  }),
  send: (isDisabled: boolean) => ({
    width: theme.vs(34),
    height: theme.vs(34),
    borderRadius: theme.vs(17),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: isDisabled ? theme.colors.white10 : theme.colors.purple,
  }),
  // over the capsule; the height comes from trayStyle and clips the strip as it rises
  // over the capsule; the height comes from trayStyle and clips the strip as it rises
  trayBox: {
    position: "absolute",
    bottom: "100%",
    left: 0,
    right: 0,
    overflow: "hidden",
  },
  // every action in one row on the shared glass, pinned to the box's bottom at its own height, so it
  // slides up out of the capsule
  tray: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: theme.s(6),
    padding: theme.s(6),
    // with the capsule's 1pt edge and the row's 4pt below, the icons sit 7pt from either side, as on top
    paddingBottom: theme.s(2),
  },
  // behind the strip and the capsule; the top comes from glassStyle. Half the 44pt height: a pill on
  // one line, a rounded box once it grows
  glass: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
    borderRadius: theme.vs(22),
    borderWidth: 1,
    borderColor: theme.colors.white10,
  },
  // the blur fills the glass, which draws the edge and clips the corners
  glassFill: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 0,
    borderRadius: 0,
  },
  // inside the glass's 1pt edge, clipped to its corners so photos scrolled sideways stay within it
  capsule: {
    margin: 1,
    overflow: "hidden",
    borderRadius: theme.vs(22) - 1,
  },
  // icons only, the name is the accessibility label: Polish names overflow a fifth of the row
  tile: (isDisabled: boolean) => ({
    flex: 1,
    alignItems: "center",
    opacity: isDisabled ? 0.4 : 1,
  }),
  // round, so the spinner's dimming cover is round too
  tileIcon: {
    overflow: "hidden",
    width: theme.vs(44),
    height: theme.vs(44),
    borderRadius: theme.vs(22),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.white8,
  },
}));
