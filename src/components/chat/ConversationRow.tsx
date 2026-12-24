import type { MenuAction, NativeActionEvent } from "@react-native-menu/menu";
import { useRecyclingState } from "@shopify/flash-list";
import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { type AccessibilityActionEvent, View } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import type { SharedValue } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiConversation, ChatRowSwipe } from "@/@types";
import {
  useDeleteChatConversation,
  useChatMembers,
  useLeaveChatGroup,
  useMyProfile,
  useUpdateMyChatConversation,
} from "@/hooks";
import { useChatDraftStore, useChatTyping } from "@/store";
import { useHapticsStore } from "@/store/hapticsStore";
import {
  Icon,
  UIAvatar,
  UIPressable,
  UISpinner,
  UIStudentName,
  UIText,
  UIAlert,
} from "@/ui";
import {
  apiErrorKey,
  chatDraftPreview,
  chatMemberNames,
  chatStatusLine,
  chatMessageText,
  chatTime,
  conversationTitle,
  chatPreviewIcon,
} from "@/utils";
import { ConversationSwipeActions } from "./ConversationSwipeActions";

type ConversationRowProps = {
  conversation: ApiConversation;
  onOpen: (id: string) => void;
  /** a swipe to the left shows Pin, Mute and Delete; off for message requests, which have Decline */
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
// A swipe to the left shows Pin, Mute and Delete, whose tap asks how: for me or for both in a direct
// chat, for me or leave in a group (the API does not delete a group for everyone)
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
  // pin and mute move or redraw the row; they wait for the swipe's close animation to end
  // (onSwipeableClose), or FlashList reorders the list while the row still slides back
  const afterCloseRef = useRef<(() => void) | null>(null);
  // FlashList reuses the row for another chat; this closes a swipe left open on the previous one
  useRecyclingState(null, [conversation.id], () => {
    afterCloseRef.current = null;
    swipeRef.current?.reset();
  });
  const { deleteChat } = useDeleteChatConversation();
  const { leave, isPending: isLeaving } = useLeaveChatGroup(conversation.id);
  const { updateMyConversation } = useUpdateMyChatConversation(conversation.id);
  const { lastMessage, unreadCount, muted, pinned } = conversation;
  const { data: profile } = useMyProfile();
  // someone typing replaces the last message, as in Telegram: in a group by name, or how many type. Names
  // come from members already loaded by opening the group; the list loads none itself
  const typingIds = useChatTyping(conversation.id).filter(
    (userId) => userId !== profile?.id,
  );
  const isTyping = typingIds.length > 0;
  const { data: memberPages } = useChatMembers(conversation.id, false);
  // an unsent draft replaces the last message, in red "Draft:", as in Telegram; the open chat's as it
  // was when it opened, so typing there does not redraw this row
  const draft = useChatDraftStore(({ drafts, openChat }) =>
    chatDraftPreview(
      openChat?.id === conversation.id
        ? openChat.draft
        : drafts[conversation.id],
      t,
    ),
  );
  // typing and a draft replace the last message and its icon
  const previewIcon =
    !isTyping && !draft && lastMessage
      ? chatPreviewIcon(lastMessage)
      : undefined;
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
  const handleSwipeClosed = () => {
    afterCloseRef.current?.();
    afterCloseRef.current = null;
  };
  // the swipe actions only show while it is open, so its close always ends with onSwipeableClose
  const closeSwipeThen = (action: () => void) => {
    afterCloseRef.current = action;
    swipeRef.current?.close();
  };

  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const deleteFor = (forEveryone: boolean) =>
    deleteChat({ id: conversation.id, forEveryone }).catch(showError);
  // deleting for both cannot be undone, so it asks first; for me the chat comes back with a new message
  const confirmDeleteForBoth = () =>
    UIAlert.show(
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
    UIAlert.show(t("chat.leaveGroupTitle"), t("chat.leaveGroupDescription"), [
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
      // in a group it clears your history and keeps you a member, unlike leaving
      title: t(isGroup ? "chat.clearHistory" : "chat.deleteForMe"),
      attributes: { destructive: true },
    },
    {
      id: isGroup ? "leave" : "forBoth",
      title: t(isGroup ? "chat.leaveGroup" : "chat.deleteForBoth"),
      attributes: { destructive: true },
    },
  ];
  // the row's icon is easy to miss, so a toast says what changed; a failed request shows its error instead
  const toggleMute = () => {
    updateMyConversation({ muted: !muted });
    toast.success(t(muted ? "chat.unmutedToast" : "chat.mutedToast"));
  };
  const togglePin = () => {
    updateMyConversation({ pinned: !pinned });
    toast.success(t(pinned ? "chat.unpinnedToast" : "chat.pinnedToast"));
  };
  const handlePinPress = () => closeSwipeThen(togglePin);
  const handleMutePress = () => closeSwipeThen(toggleMute);
  const runRowAction = (id: string) => {
    if (id === "pin") return closeSwipeThen(togglePin);
    if (id === "mute") return closeSwipeThen(toggleMute);
    swipeRef.current?.close();
    if (id === "forMe") return deleteFor(false);
    if (id === "forBoth") return confirmDeleteForBoth();
    if (id === "leave") return confirmLeave();
  };
  const handleDeleteAction = ({ nativeEvent }: NativeActionEvent) =>
    runRowAction(nativeEvent.event);
  // a screen reader cannot swipe, so the row offers the same choices as actions
  const handleAccessibilityAction = ({
    nativeEvent,
  }: AccessibilityActionEvent) => runRowAction(nativeEvent.actionName);
  const rowActions = [
    { id: "pin", title: t(pinned ? "chat.unpin" : "chat.pin") },
    { id: "mute", title: t(muted ? "chat.unmute" : "chat.mute") },
    ...deleteActions,
  ];
  const renderSwipeActions = (
    _progress: SharedValue<number>,
    translation: SharedValue<number>,
  ) => (
    <ConversationSwipeActions
      translation={translation}
      isPinned={pinned}
      onPinPress={handlePinPress}
      isMuted={muted}
      onMutePress={handleMutePress}
      deleteActions={deleteActions}
      onDeleteAction={handleDeleteAction}
    />
  );

  const row = (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={[
        title,
        muted && t("chat.muted"),
        pinned && t("chat.pinned"),
      ]
        .filter(Boolean)
        .join(", ")}
      accessibilityState={{ busy: isLeaving }}
      accessibilityActions={
        canDelete
          ? rowActions.map(({ id, title: label }) => ({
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
          <UIAvatar
            size="lg"
            imageSrc={conversation.avatarUrl ?? conversation.peer?.avatarUrl}
            frame={conversation.peer?.style?.frame}
          />
          {conversation.presence?.online ? (
            <View
              accessibilityLabel={t("chat.online")}
              style={styles.onlineDot}
            />
          ) : null}
        </View>
        <View style={styles.text}>
          <View style={styles.line}>
            <View style={styles.name}>
              <UIStudentName
                name={title}
                look={conversation.peer?.style}
                size="rg"
                weight="semibold"
                numberOfLines={1}
                style={styles.nameText}
              />
            </View>
            {muted ? (
              <Icon
                name="bell-off"
                size={16}
                uniProps={(theme) => ({ color: theme.colors.white40 })}
              />
            ) : null}
            <UIText size="sm" color="secondary">
              {chatTime(
                Date.parse(lastMessage?.createdAt ?? conversation.createdAt),
                i18n.resolvedLanguage ?? "en",
              )}
            </UIText>
          </View>
          <View style={styles.line}>
            <View style={styles.preview}>
              {previewIcon ? (
                <Icon
                  name={previewIcon}
                  size={18}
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
                  chatStatusLine(
                    conversation,
                    typingIds,
                    chatMemberNames(
                      memberPages?.pages.flatMap((page) => page.items ?? []) ??
                        [],
                      t,
                    ),
                    t,
                    i18n.resolvedLanguage ?? "en",
                  )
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
                  // e.g. a programme group a student was put into, before anyone wrote
                  t("chat.noMessages")
                )}
              </UIText>
            </View>
            {unreadCount > 0 ? (
              <View style={styles.badge(muted)}>
                <UIText size="xs" weight="semibold">
                  {unreadCount}
                </UIText>
              </View>
            ) : pinned ? (
              <Icon
                name="pin"
                size={16}
                uniProps={(theme) => ({ color: theme.colors.white40 })}
              />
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
      onSwipeableClose={handleSwipeClosed}
      renderRightActions={renderSwipeActions}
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
    // the list runs edge to edge, so the row pads itself: the swipe's blocks then reach the screen's
    // edge and keep this gap from the time
    paddingVertical: theme.vs(10),
    paddingHorizontal: theme.s(16),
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
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  nameText: { flexShrink: 1 },
  // fills the line, so the badge and the pin stay at the right edge, under the time
  preview: {
    flex: 1,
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
  // a muted chat's count is grey, as in Telegram: it still counts, but nothing rings
  badge: (isMuted: boolean) => ({
    paddingVertical: theme.vs(1),
    paddingHorizontal: theme.s(7),
    borderRadius: theme.vs(999),
    backgroundColor: isMuted ? theme.colors.white20 : theme.colors.purple,
  }),
}));
