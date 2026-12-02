import type { MenuAction, NativeActionEvent } from "@react-native-menu/menu";
import { useRecyclingState } from "@shopify/flash-list";
import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, type AccessibilityActionEvent, View } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import type { SharedValue } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiConversation, ChatRowSwipe } from "@/@types";
import {
  useDeleteChatConversation,
  useLeaveChatGroup,
  useMyProfile,
} from "@/hooks";
import { useChatDraftStore, useChatTyping } from "@/store";
import { useHapticsStore } from "@/store/hapticsStore";
import { Icon, UIAvatar, UIPressable, UISpinner, UIText } from "@/ui";
import {
  apiErrorKey,
  chatMessageText,
  chatTime,
  conversationTitle,
  isChatPhotoMessage,
} from "@/utils";
import { ConversationDeleteAction } from "./ConversationDeleteAction";

type ConversationRowProps = {
  conversation: ApiConversation;
  onOpen: (id: string) => void;
  /** a swipe to the left shows Delete; off for message requests, which have Decline */
  canDelete?: boolean;
  /** some row shows Delete: a tap on any row only closes it */
  isSwipeShown: boolean;
  /** this row's Delete showed; `close` shuts it, for the list to call on a tap elsewhere */
  onSwipeOpen: (swipe: ChatRowSwipe) => void;
  onSwipeClose: (id: string) => void;
  /** a tap on a row while some row shows Delete */
  onSwipeDismiss: () => void;
};

// one conversation in the chat list: who, when, the last message and the unread count.
// A swipe to the left shows Delete, whose tap asks how: for me or for both in a direct chat, for me
// or leave in a group (the API does not delete a group for everyone)
export const ConversationRow = ({
  conversation,
  onOpen,
  canDelete = false,
  isSwipeShown,
  onSwipeOpen,
  onSwipeClose,
  onSwipeDismiss,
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
  // an unsent text replaces the last message, in red "Draft:", as in Telegram
  const draft = useChatDraftStore(
    ({ drafts }) => drafts[conversation.id]?.text.trim() ?? "",
  );
  const title = conversationTitle(conversation, t);
  const isGroup = conversation.kind === "group";
  const handlePress = () =>
    isSwipeShown ? onSwipeDismiss() : onOpen(conversation.id);
  // a swipe that locks open answers with a tap
  const handleSwipeOpen = () => {
    onSwipeOpen({
      id: conversation.id,
      close: () => swipeRef.current?.close(),
    });
    if (useHapticsStore.getState().enabled)
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };
  const handleSwipeClose = () => onSwipeClose(conversation.id);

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
  const renderDeleteAction = (
    _progress: SharedValue<number>,
    translation: SharedValue<number>,
  ) => (
    <ConversationDeleteAction
      translation={translation}
      actions={deleteActions}
      onPressAction={handleDeleteAction}
    />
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
              {!isTyping &&
              !draft &&
              lastMessage &&
              isChatPhotoMessage(lastMessage) ? (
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
                  isTyping
                    ? "link"
                    : unreadCount > 0 && !draft
                      ? "white"
                      : "secondary"
                }
                numberOfLines={1}
                style={styles.previewText}
              >
                {isTyping ? (
                  t("chat.typing")
                ) : draft ? (
                  <>
                    <UIText size="body" color="error">
                      {t("chat.draft")}
                    </UIText>{" "}
                    {draft}
                  </>
                ) : lastMessage ? (
                  chatMessageText(lastMessage, t)
                ) : (
                  ""
                )}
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
      onSwipeableWillOpen={handleSwipeOpen}
      onSwipeableWillClose={handleSwipeClose}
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
