import {
  type MenuAction,
  MenuView,
  type NativeActionEvent,
} from "@react-native-menu/menu";
import { useRecyclingState } from "@shopify/flash-list";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, type AccessibilityActionEvent, View } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiConversation } from "@/@types";
import {
  useDeleteChatConversation,
  useLeaveChatGroup,
  useMyProfile,
} from "@/hooks";
import { useChatTyping } from "@/store";
import { Icon, UIAvatar, UIPressable, UISpinner, UIText } from "@/ui";
import {
  apiErrorKey,
  chatMessageText,
  chatTime,
  conversationTitle,
  isChatPhotoMessage,
} from "@/utils";

type ConversationRowProps = {
  conversation: ApiConversation;
  onOpen: (id: string) => void;
  /** a swipe to the left shows Delete; off for message requests, which have Decline */
  canDelete?: boolean;
};

// one conversation in the chat list: who, when, the last message and the unread count.
// A swipe to the left shows Delete, whose tap asks how: for me or for both in a direct chat, for me
// or leave in a group (the API does not delete a group for everyone)
export const ConversationRow = ({
  conversation,
  onOpen,
  canDelete = false,
}: ConversationRowProps) => {
  const { t, i18n } = useTranslation();
  const swipeRef = useRef<SwipeableMethods>(null);
  // FlashList reuses the row for another chat; this closes a swipe left open on the previous one
  useRecyclingState(null, [conversation.id], () => swipeRef.current?.reset());
  const { deleteChat } = useDeleteChatConversation();
  const { leave, isPending: isLeaving } = useLeaveChatGroup(conversation.id);
  const { lastMessage, unreadCount } = conversation;
  const { data: profile } = useMyProfile();
  // someone typing replaces the last message, as in Telegram
  const isTyping = useChatTyping(conversation.id).some(
    (userId) => userId !== profile?.id,
  );
  const title = conversationTitle(conversation, t);
  const isGroup = conversation.kind === "group";
  const handlePress = () => onOpen(conversation.id);

  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const deleteFor = (forEveryone: boolean) =>
    deleteChat({ id: conversation.id, forEveryone }).catch(showError);
  // deleting for both cannot be undone, so it asks first; for me the chat comes back with a new message
  const confirmDeleteForBoth = () =>
    Alert.alert(
      t("chat.deleteForBothTitle"),
      t("chat.deleteForBothDescription", { name: title }),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("chat.deleteForBoth"),
          style: "destructive",
          onPress: () => deleteFor(true),
        },
      ],
    );
  const confirmLeave = () =>
    Alert.alert(t("chat.leaveGroupTitle"), t("chat.leaveGroupDescription"), [
      { text: t("postComposer.cancel"), style: "cancel" },
      {
        text: t("chat.leaveGroup"),
        style: "destructive",
        onPress: () => leave().catch(showError),
      },
    ]);
  const deleteActions: MenuAction[] = [
    {
      id: "forMe",
      title: t("chat.deleteForMe"),
      attributes: { destructive: true },
    },
    isGroup
      ? {
          id: "leave",
          title: t("chat.leaveGroup"),
          attributes: { destructive: true },
        }
      : {
          id: "forBoth",
          title: t("chat.deleteForBoth"),
          attributes: { destructive: true },
        },
  ];
  const runDeleteAction = (id: string) => {
    swipeRef.current?.close();
    if (id === "forMe") return deleteFor(false);
    if (id === "forBoth") return confirmDeleteForBoth();
    if (id === "leave") return confirmLeave();
  };
  const handleDeleteAction = ({ nativeEvent }: NativeActionEvent) =>
    runDeleteAction(nativeEvent.event);
  // a screen reader cannot swipe, so the row offers the same choices as actions
  const handleAccessibilityAction = ({
    nativeEvent,
  }: AccessibilityActionEvent) => runDeleteAction(nativeEvent.actionName);
  const renderDeleteAction = () => (
    <MenuView actions={deleteActions} onPressAction={handleDeleteAction}>
      {/* the menu takes the tap; the button only draws it */}
      <View
        pointerEvents="none"
        accessibilityLabel={t("chat.delete")}
        style={styles.deleteAction}
      >
        <Icon name="trash" size={20} />
      </View>
    </MenuView>
  );

  const row = (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: isLeaving }}
      accessibilityActions={
        canDelete
          ? deleteActions.map(({ id, title: label }) => ({
              name: id ?? "",
              label,
            }))
          : undefined
      }
      onAccessibilityAction={canDelete ? handleAccessibilityAction : undefined}
      disabled={isLeaving}
      onPress={handlePress}
      style={styles.pressable}
    >
      <View style={styles.row}>
        <View>
          <UIAvatar size="lg" imageSrc={conversation.peer?.avatarUrl} />
          {conversation.presence?.online ? (
            <View
              accessibilityLabel={t("chat.online")}
              style={styles.onlineDot}
            />
          ) : null}
        </View>
        <View style={styles.text}>
          <View style={styles.line}>
            <UIText
              size="rg"
              weight="semibold"
              numberOfLines={1}
              style={styles.name}
            >
              {title}
            </UIText>
            <UIText size="sm" color="secondary">
              {chatTime(
                Date.parse(lastMessage?.createdAt ?? conversation.createdAt),
                i18n.resolvedLanguage ?? "en",
              )}
            </UIText>
          </View>
          <View style={styles.line}>
            <View style={styles.preview}>
              {!isTyping && lastMessage && isChatPhotoMessage(lastMessage) ? (
                <Icon
                  name="camera"
                  size={16}
                  uniProps={(theme) => ({
                    color:
                      unreadCount > 0
                        ? theme.colors.white
                        : theme.colors.white60,
                  })}
                />
              ) : null}
              <UIText
                size="body"
                color={
                  isTyping ? "link" : unreadCount > 0 ? "white" : "secondary"
                }
                numberOfLines={1}
                style={styles.previewText}
              >
                {isTyping
                  ? t("chat.typing")
                  : lastMessage
                    ? chatMessageText(lastMessage, t)
                    : ""}
              </UIText>
            </View>
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <UIText size="xs" weight="semibold">
                  {unreadCount}
                </UIText>
              </View>
            ) : null}
          </View>
        </View>
        {isLeaving ? <UISpinner /> : null}
      </View>
    </UIPressable>
  );

  if (!canDelete) return row;
  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      renderRightActions={renderDeleteAction}
      rightThreshold={40}
      friction={2}
      overshootRight={false}
    >
      {row}
    </ReanimatedSwipeable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // opaque, so the Delete button behind it shows only as the row slides away
  pressable: {
    backgroundColor: theme.colors.ink,
  },
  deleteAction: {
    width: theme.s(72),
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.red,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    // lines up with the filters; the page already pads the sides
    paddingVertical: theme.vs(10),
  },
  text: {
    flex: 1,
    gap: theme.vs(3),
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  name: {
    flex: 1,
  },
  // badge sits right after the preview, not pinned to the edge
  preview: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  previewText: {
    flexShrink: 1,
  },
  // the other student has the app open; ringed in the page colour so it reads over the avatar
  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: theme.vs(14),
    height: theme.vs(14),
    borderRadius: theme.vs(7),
    borderWidth: 2,
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.green,
  },
  badge: {
    paddingVertical: theme.vs(1),
    paddingHorizontal: theme.s(7),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.blue,
  },
}));
