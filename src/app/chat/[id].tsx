import { zodResolver } from "@hookform/resolvers/zod";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  BottomSheetModalProvider,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { FlashListRef } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Keyboard, LayoutChangeEvent, View } from "react-native";
import {
  KeyboardAvoidingView,
  KeyboardController,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type {
  ApiChatMessage,
  ChatReactionEmoji,
  MessageFormValues,
  SearchFormValues,
} from "@/@types";
import {
  ChatRequestBar,
  ChatSearchBar,
  ChatThread,
  ChatThreadSkeleton,
  TypingDots,
  EventFormSheet,
  MessageComposer,
  MessageMenu,
  MessageStarters,
  PollFormSheet,
  PollVotesSheet,
  ReactionsSheet,
  ShareToChatSheet,
} from "@/components/chat";
import { ReportSheet } from "@/components/report";
import {
  useChatConversation,
  useChatPeerRead,
  useChatThreadMessages,
  useChatThreadSearch,
  useCreateChatRequest,
  useDeleteChatMessage,
  useEditChatMessage,
  useMarkChatRead,
  useMyProfile,
  usePublicProfile,
  useSendChatMessage,
  useSendChatTyping,
} from "@/hooks";
import { getChatDraft, useChatDraftStore, useChatTyping } from "@/store";
import { chatSearchSchema, messageSchema } from "@/schemas";
import {
  apiErrorKey,
  authorName,
  CHAT_REPLY_STARTERS,
  CHAT_STARTERS,
  chatMessageText,
  chatStatusLine,
  chatStudentName,
  conversationTitle,
  mergeChatDraft,
  refreshChatPhotos,
  shownChatReactions,
  staffAccessibilityName,
} from "@/utils";
import {
  Icon,
  UIAvatar,
  UIEmpty,
  UIGlass,
  UIIconButton,
  UIPage,
  UIPressable,
  UIQueryError,
  UISearchOverlay,
  UISkeleton,
  UIStaffName,
  UIText,
  UIAlert,
} from "@/ui";
import { VerifiedTick } from "@/components/profile";

export default function ConversationScreen() {
  // with a userId, a draft: no conversation exists until the first message goes out as a request
  // fromProfile: a draft opened from the student's profile, which is the screen below it
  const { id, userId, fromProfile } = useLocalSearchParams<{
    id: string;
    userId?: string;
    fromProfile?: string;
  }>();
  const isDraft = Boolean(userId);
  const { t, i18n } = useTranslation();
  const { data: profile } = useMyProfile();
  const {
    data: conversation,
    isError,
    refetch,
  } = useChatConversation(id, !isDraft);
  const { data: student } = usePublicProfile(userId ?? "", isDraft);
  const { createRequest, isPending: isCreatingRequest } =
    useCreateChatRequest();
  // `query` is applied only on submit, as in the feed; the form holds the text being typed. The thread
  // stays whole and the bar under the header steps through the matches
  const {
    control: searchControl,
    handleSubmit: handleSearchFormSubmit,
    reset: resetSearch,
  } = useForm<SearchFormValues>({
    resolver: zodResolver(chatSearchSchema),
    defaultValues: { search: "" },
  });
  const [isSearching, setIsSearching] = useState(false);
  const {
    query: searchQuery,
    matchIndex,
    matchCount,
    matchId,
    jump,
    hasOlderMatches,
    isSearchFetching,
    searchError,
    search,
    clearSearch,
    showOlderMatch,
    showNewerMatch,
  } = useChatThreadSearch(id);
  // a tap on a reply's quote goes to the answered message the way a search match does, its pages loaded
  // around it when it is older than the thread holds; a search takes over. `count` makes each tap a jump
  const [quoteJump, setQuoteJump] = useState<{ id?: string; count: number }>({
    count: 0,
  });
  const targetId = matchId ?? quoteJump.id;
  const jumpKey = matchId ? `search-${jump}` : `quote-${quoteJump.count}`;
  const {
    messages,
    isPending: areMessagesPending,
    isAroundMatch,
    isMatchDeleted,
    aroundError,
    refetchAround,
    isFetchingOlder,
    isFetchingNewer,
    loadOlder,
    loadNewer,
    matchIndexInThread,
  } = useChatThreadMessages(id, targetId, !isDraft);
  // ready messages wait over the field in an empty chat and for a request not answered yet
  const isEmptyChat =
    isDraft ||
    (conversation?.kind === "direct" &&
      !areMessagesPending &&
      !messages.length);
  const isAnsweringRequest =
    conversation?.status === "pending" &&
    conversation.incoming &&
    !areMessagesPending &&
    messages[0]?.sender.id !== profile?.id;
  const { sendMessage, isPending: isSendingMessage } = useSendChatMessage(id);
  const {
    deleteMessage,
    isPending: isDeletingMessage,
    deletingId,
  } = useDeleteChatMessage(id);
  const { editMessage, isPending: isEditingMessage } = useEditChatMessage(id);
  const { markRead } = useMarkChatRead(id);
  const notifyTyping = useSendChatTyping(id);
  const typists = useChatTyping(id).filter(
    ({ userId }) => userId !== profile?.id,
  );
  const { data: streamPeerReadSeq = 0 } = useChatPeerRead(id);
  // the saved position covers a direct chat from launch; the stream's moves it on, and is a group's only one
  const peerReadSeq = Math.max(
    conversation?.peerLastReadSeq ?? 0,
    streamPeerReadSeq,
  );
  const isGroup = conversation?.kind === "group";
  const queryClient = useQueryClient();
  const reportRef = useRef<BottomSheetModal>(null);
  const pollRef = useRef<BottomSheetModal>(null);
  const eventRef = useRef<BottomSheetModal>(null);
  const forwardRef = useRef<BottomSheetModal>(null);
  const [reportedMessageId, setReportedMessageId] = useState("");
  const [forwardedMessageId, setForwardedMessageId] = useState("");
  const reactionsRef = useRef<BottomSheetModal>(null);
  // the message whose reactions the sheet lists, and the emoji chip picked there
  const [reactionsMessageId, setReactionsMessageId] = useState("");
  const [reactionsEmoji, setReactionsEmoji] = useState<ChatReactionEmoji>();
  const pollVotesRef = useRef<BottomSheetModal>(null);
  // the poll whose votes the sheet lists, and the option opened there
  const [pollVotesMessageId, setPollVotesMessageId] = useState("");
  const [pollVotesOptionId, setPollVotesOptionId] = useState<number>();
  // the composer is this chat's draft, as in Telegram: its text, photos and quote stay when the student
  // leaves, and a failed send goes back into it (src/store/chatDraftStore.ts)
  const setDraft = useChatDraftStore(({ setDraft }) => setDraft);
  // the chat list under this chat keeps its draft as it was until the chat closes (ConversationRow)
  const setOpenChat = useChatDraftStore(({ setOpenChat }) => setOpenChat);
  useFocusEffect(() => {
    setOpenChat(id);
    return () => setOpenChat(undefined);
  });
  // the message the next one answers, quoted above the composer
  const replyTo =
    useChatDraftStore(({ drafts }) => drafts[id]?.replyTo) ?? null;
  const setReplyTo = (message: ApiChatMessage | null) =>
    setDraft(id, { replyTo: message ?? undefined });
  // the student's own message whose text the composer is changing; its text is no draft
  const [editing, setEditing] = useState<ApiChatMessage | null>(null);
  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setFocus,
    formState: { isValid, isDirty, defaultValues },
  } = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      text: getChatDraft(id).text,
      photos: getChatDraft(id).photos,
    },
    mode: "onChange",
  });
  // the resolver tells isValid a moment after mount, so an opened draft's send button would flash grey;
  // untouched, the field holds its defaults, which are checked here at once
  const isMessageValid = isDirty
    ? isValid
    : messageSchema.safeParse(defaultValues).success;
  // what the student types or picks is kept as the draft (MessageComposer), except an edit's text
  const handleDraftChange = (draft: Partial<MessageFormValues>) =>
    setDraft(id, draft);
  const clearComposer = () => {
    reset({ text: "", photos: [] });
    setDraft(id, { text: "", photos: [] });
  };
  // the draft back in the field after an edit, which borrowed it
  const restoreComposer = () => {
    const { text, photos } = getChatDraft(id);
    reset({ text, photos });
  };
  const { bottom: bottomInset } = useSafeAreaInsets();
  // a message request: the sender has one text message, then waits; the recipient's answer accepts it
  const isRequestBlocking =
    conversation?.status === "pending" &&
    !conversation.incoming &&
    conversation.lastSeq > 0;

  // an open thread is read up to its newest message: on entering, and again as each new one arrives;
  // a failed mark waits for the next message rather than retrying
  const lastSeq = conversation?.lastSeq ?? 0;
  const isBehind = conversation ? conversation.lastReadSeq < lastSeq : false;
  useEffect(() => {
    if (isBehind) markRead(lastSeq);
  }, [lastSeq, isBehind, markRead]);

  // the photos picked in the composer go out with the text in one message (the text may be empty then).
  // The message shows at once, but the field keeps its text until the API takes it: a refused text (such
  // as a banned word) stays there to fix, and a multiline field set back from code kept a one-line height
  const send = async ({ text, photos }: MessageFormValues) => {
    if (userId) {
      try {
        const { id: createdId } = await createRequest(userId, text);
        // the same screen turns into the conversation, without a transition
        router.setParams({ id: createdId, userId: undefined });
        clearComposer();
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
      return;
    }
    // an edit keeps the field until the API takes the new text, so a refused one stays there to fix
    if (editing) {
      try {
        await editMessage(editing.id, text);
        setEditing(null);
        restoreComposer();
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
      return;
    }
    // the sent message shows in the whole thread, not among the matches
    handleSearchClear();
    // the message shows in the thread at once, as in Telegram, so the field clears right away instead of
    // showing it twice; a failed one goes back into the field
    clearComposer();
    // the quote leaves the composer as the message goes out, as in Telegram
    setReplyTo(null);
    // down to the sent message from wherever the student scrolled, as in Telegram. A grown composer
    // (photos, a quote, lines) first shrinks back over a few frames, and the keyboard library shifts the
    // thread on each of them; on Android it shifts it off the end, as the end there is always offset 0.
    // So it scrolls once the composer is back to its height (handleComposerLayout). At the end already, the
    // library keeps it there itself: a second scroll landed short by the shrink on a slow first send
    if (!isLatestVisible || isAroundMatch) {
      if (composerGrowth.get() > 0) isScrollAfterSendRef.current = true;
      else scrollToLatest(0);
    }
    sendMessage(
      { text, photos, replyTo: replyTo ?? undefined },
      {
        // beside whatever was typed since; the quote comes back through the draft (useSendChatMessage)
        onError: (error) => {
          toast.error(t(apiErrorKey(error)));
          const merged = mergeChatDraft(getValues(), { text, photos });
          const options = { shouldValidate: true, shouldDirty: true };
          setValue("text", merged.text, options);
          setValue("photos", merged.photos, options);
        },
      },
    );
  };
  const handleStarterPress = (text: string) =>
    send({ text, photos: getValues("photos") });
  // built on press: send scrolls the thread through its ref, which may not be read during render
  const handleSendPress = () => handleSubmit(send)();
  // an edit and a reply share the bar above the field: starting one drops the other, and an edit's
  // text leaves the field with it
  const handleEditCancel = () => {
    setEditing(null);
    restoreComposer();
  };
  const handleReplyMessage = (message: ApiChatMessage) => {
    if (editing) handleEditCancel();
    setReplyTo(message);
    setFocus("text");
  };
  const handleReplyCancel = () => setReplyTo(null);
  const handleEditMessage = (message: ApiChatMessage) => {
    setReplyTo(null);
    setEditing(message);
    // the draft stays in the store meanwhile, and comes back after the edit
    reset({ text: message.body ?? "", photos: [] });
    setFocus("text");
  };
  // the composer's keyboard would cover the sheet's list
  const handleForwardMessage = (message: ApiChatMessage) => {
    Keyboard.dismiss();
    setForwardedMessageId(message.id);
    forwardRef.current?.present();
  };
  const handleReactionsPress = (
    message: ApiChatMessage,
    emoji?: ChatReactionEmoji,
  ) => {
    Keyboard.dismiss();
    setReactionsMessageId(message.id);
    setReactionsEmoji(emoji);
    reactionsRef.current?.present();
  };
  // opens on the poll's options; a tap on one shows who chose it
  const handlePollVotersPress = (message: ApiChatMessage) => {
    Keyboard.dismiss();
    setPollVotesMessageId(message.id);
    setPollVotesOptionId(undefined);
    pollVotesRef.current?.present();
  };
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const handleSheetDismiss = () => setIsSheetOpen(false);
  // the composer's keyboard would cover the sheet's form; freeze only once it is gone, or the
  // composer misses it closing and stays up behind the sheet
  const handlePollPress = async () => {
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    pollRef.current?.present();
  };
  const handleEventPress = async () => {
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    eventRef.current?.present();
  };

  // the message menu: Report opens the report sheet; Delete removes your own message for everyone,
  // and it stays as a "Message deleted" line
  const handleReportMessage = async (message: ApiChatMessage) => {
    await KeyboardController.dismiss();
    setIsSheetOpen(true);
    setReportedMessageId(message.id);
    reportRef.current?.present();
  };
  // the alert takes the field's focus and iOS gives it back after, so the keyboard would close and reopen
  const handleDeleteMessage = async (message: ApiChatMessage) => {
    // one at a time: the message being deleted is dimmed and has no menu
    if (isDeletingMessage) return;
    await KeyboardController.dismiss();
    const confirmDelete = async () => {
      try {
        await deleteMessage(message.id);
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    };
    UIAlert.show(
      t("chat.deleteMessageTitle"),
      t("chat.deleteMessageDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        { text: t("app.remove"), style: "destructive", onPress: confirmDelete },
      ],
    );
  };

  // a photo whose link expired loads again with a fresh one; a failed refresh leaves the placeholder
  const handlePhotoError = (message: ApiChatMessage) =>
    refreshChatPhotos(queryClient, message).catch(() => undefined);

  const handleSearchSubmit = handleSearchFormSubmit(
    ({ search: text }) => {
      search(text);
      Keyboard.dismiss();
    },
    // the API's 1 to 5 words of 3+ characters; the overlay stays open to fix the text
    ({ search: field }) => {
      if (field?.message) toast.error(t(field.message));
    },
  );
  const handleSearchClear = () => {
    clearSearch();
    resetSearch();
    setQuoteJump(({ count }) => ({ count }));
  };
  // the search field only exists while the keyboard is up; blurring it closes it, the query stays
  const handleSearchPress = () => setIsSearching(true);
  const handleSearchBlur = () => setIsSearching(false);
  // scrolled up the thread, a round button over the composer jumps back to the newest message
  const threadRef = useRef<FlashListRef<ApiChatMessage>>(null);
  // by id, not by an index into messages, so the handler stays the same and Message's memo holds
  // the search closes without handleSearchClear, which the compiler leaves unmemoized: depending on it
  // made this handler new on every render, and every message re-rendered while the student typed
  const handleReplyQuotePress = (messageId: string) => {
    if (searchQuery) {
      clearSearch();
      resetSearch();
    }
    setQuoteJump(({ count }) => ({ id: messageId, count: count + 1 }));
  };
  const [isLatestVisible, setIsLatestVisible] = useState(true);
  // each search or arrow press brings its match to the middle once its pages load; newer pages joining
  // under it later shift its index but do not pull the thread back
  const scrolledJumpRef = useRef("");
  useEffect(() => {
    if (matchIndexInThread < 0 || scrolledJumpRef.current === jumpKey) return;
    scrolledJumpRef.current = jumpKey;
    threadRef.current?.scrollToIndex({
      index: matchIndexInThread,
      viewPosition: 0.5,
      animated: true,
    });
  }, [matchIndexInThread, jumpKey]);
  // the match scrolled to lights up once per search or arrow press, then fades back
  const [highlightEndedJump, setHighlightEndedJump] = useState("");
  const highlightedId =
    matchIndexInThread >= 0 && highlightEndedJump !== jumpKey
      ? targetId
      : undefined;
  const handleHighlightEnd = () => setHighlightEndedJump(jumpKey);
  // with the keyboard open the newest message sits below offset 0, by KeyboardChatScrollView's lift;
  // the end lies past the keyboard and past what the composer has grown by (lines, photos, a quote)
  const scrollToLatest = (growth: number) => {
    const lift = KeyboardController.isVisible()
      ? Math.max(0, KeyboardController.state().height - bottomInset)
      : 0;
    threadRef.current?.scrollToOffset({
      offset: -(lift + growth),
      animated: true,
    });
  };
  const handleLatestPress = () => {
    // the pages around an old match do not reach the newest message: back to the whole thread, and
    // down to its end too, or the thread stayed where it was as its pages swapped
    if (isAroundMatch) handleSearchClear();
    scrollToLatest(composerGrowth.get());
  };
  // the thread leaves room under its newest message for the composer floating over it
  const [composerHeight, setComposerHeight] = useState(0);
  // the composer's tray, as it opens and closes; the thread rises with it on the UI thread
  const trayHeight = useSharedValue(0);
  // how far the composer has grown past composerHeight (more lines, a reply, photos): the thread
  // follows it on the UI thread instead of re-rendering with a new padding a frame late
  const composerGrowth = useSharedValue(0);
  // a send from a grown composer scrolls down once the composer has shrunk back (see send)
  const isScrollAfterSendRef = useRef(false);
  const handleComposerLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    // only growth goes through the shared value, an inset never goes below zero: a composer smaller
    // than the measure (a restored long draft sent) becomes the new measure
    const isGrown = Boolean(composerHeight) && height >= composerHeight;
    const growth = isGrown ? height - composerHeight : 0;
    composerGrowth.set(growth);
    if (!isGrown) setComposerHeight(height);
    // the last frames of the shrink land within a point of the measure
    if (isScrollAfterSendRef.current && growth < 1) {
      isScrollAfterSendRef.current = false;
      // a frame later: started in the shrink's own frame, the scroll landed short by the shrink (KeyboardChatScrollView)
      requestAnimationFrame(() => scrollToLatest(0));
    }
  };
  const latestStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -trayHeight.value }],
  }));
  // onLayout reports a frame after the thread first draws, and a cached thread drew behind the composer,
  // then jumped. Read before that frame (synchronous in the New Architecture) when the thread or its
  // skeleton appears, as the composer may change in that same commit; onLayout keeps up after that
  const composerRef = useRef<View>(null);
  useLayoutEffect(() => {
    const height = composerRef.current?.getBoundingClientRect().height;
    if (!height) return;
    setComposerHeight(height);
    composerGrowth.set(0);
  }, [areMessagesPending, composerGrowth]);

  const title = conversation
    ? conversationTitle(conversation, t)
    : authorName(student) || t("apiState.student");
  // the other student of a direct chat, or of a draft; a group has none
  const peer = conversation ? conversation.peer : student;
  const statusLine = conversation
    ? chatStatusLine(conversation, typists, t, i18n.resolvedLanguage ?? "en")
    : undefined;

  // a group opens its members and settings; a direct chat opens the other student's profile
  const handleHeaderPress = () => {
    if (conversation?.kind === "group") {
      return router.push({ pathname: "/chat/group/[id]", params: { id } });
    }
    // back to the profile below; a push would move that profile up (one per student) and lose it from Back
    if (fromProfile) return router.back();
    const peerId = conversation?.peer?.id ?? userId;
    // fromChat: the profile's Message button comes back here instead of opening this chat again
    if (peerId)
      router.push({
        pathname: "/student/[id]",
        params: { id: peerId, fromChat: "1" },
      });
  };

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/chat");
  };

  return (
    // its own sheet layer, inside this screen: a sheet stays open under a profile opened from it and is
    // there as it was on the way back, instead of drawing over the next screen
    <BottomSheetModalProvider>
      <UIPage>
        <View style={styles.page}>
          <View style={styles.header}>
            <UIIconButton
              size="lg"
              accessibilityRole="button"
              accessibilityLabel={t("app.back")}
              onPress={handleBackPress}
              style={styles.back}
            >
              <Icon name="chevron-left" size={24} />
            </UIIconButton>
            {conversation || isDraft ? (
              <UIPressable
                accessibilityRole="button"
                accessibilityLabel={staffAccessibilityName(title, peer, t)}
                onPress={handleHeaderPress}
                style={styles.identity}
              >
                <UIAvatar
                  size="sm"
                  imageSrc={
                    conversation?.avatarUrl ??
                    conversation?.peer?.avatarUrl ??
                    student?.avatarUrl
                  }
                  frame={peer?.style?.frame}
                />
                <View style={styles.who}>
                  <UIStaffName
                    name={title}
                    staff={peer}
                    size="rg"
                    weight="semibold"
                  >
                    {peer ? <VerifiedTick size="md" /> : null}
                  </UIStaffName>
                  {statusLine ? (
                    <View style={styles.status}>
                      {typists.length ? <TypingDots /> : null}
                      <UIText
                        size="xs"
                        color={
                          typists.length || conversation?.presence?.online
                            ? "link"
                            : "secondary"
                        }
                        numberOfLines={1}
                        style={styles.statusText}
                      >
                        {statusLine}
                      </UIText>
                    </View>
                  ) : null}
                </View>
              </UIPressable>
            ) : (
              // the avatar and the name, until the conversation loads
              <View style={styles.identity}>
                <UISkeleton width={32} height={32} borderRadius={16} />
                <UISkeleton width={140} height={16} borderRadius={8} />
              </View>
            )}
            {conversation ? (
              <UIIconButton
                size="lg"
                accessibilityRole="button"
                accessibilityLabel={t("chat.threadSearch")}
                onPress={handleSearchPress}
              >
                <Icon name="search" size={20} />
              </UIIconButton>
            ) : null}
          </View>
          {searchQuery ? (
            <ChatSearchBar
              query={searchQuery}
              index={matchIndex}
              count={matchCount}
              hasMore={hasOlderMatches}
              isBusy={isSearchFetching}
              errorMessage={
                searchError
                  ? t(apiErrorKey(searchError))
                  : isMatchDeleted
                    ? t("chat.deletedMessage")
                    : undefined
              }
              onOlder={showOlderMatch}
              onNewer={showNewerMatch}
              onClose={handleSearchClear}
            />
          ) : null}
          {isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : isAroundMatch && aroundError ? (
            <UIQueryError
              message={t("apiState.error")}
              onRetry={refetchAround}
            />
          ) : !isDraft && areMessagesPending ? (
            <ChatThreadSkeleton composerHeight={composerHeight} />
          ) : (
            <ChatThread
              ref={threadRef}
              messages={messages}
              myId={profile?.id}
              composerHeight={composerHeight}
              composerGrowth={composerGrowth}
              trayHeight={trayHeight}
              onEndReached={loadOlder}
              isFetchingOlder={isFetchingOlder}
              onStartReached={isAroundMatch ? loadNewer : undefined}
              isFetchingNewer={isFetchingNewer}
              onLatestVisible={setIsLatestVisible}
              peerReadSeq={peerReadSeq}
              isGroup={isGroup}
              myColorHue={profile?.style?.messageHue}
              onDeleteMessage={handleDeleteMessage}
              onReplyMessage={handleReplyMessage}
              onReplyQuotePress={handleReplyQuotePress}
              onForwardMessage={handleForwardMessage}
              onEditMessage={handleEditMessage}
              onReactionsPress={handleReactionsPress}
              onPollVotersPress={handlePollVotersPress}
              deletingId={deletingId}
              onReportMessage={handleReportMessage}
              onPhotoError={handlePhotoError}
              isKeyboardFrozen={isSearching || isSheetOpen}
              highlightedId={highlightedId}
              onHighlightEnd={handleHighlightEnd}
            />
          )}
          {isError ? null : (
            // over the list's bottom, so messages scroll on under it; the inverted thread keeps its newest
            // message above it. UIPage already lifts it off the home indicator; above the keyboard that gap is dropped
            <KeyboardStickyView
              // search or a sheet owns the keyboard; the composer behind stays put
              enabled={!isSearching && !isSheetOpen}
              offset={{ opened: bottomInset }}
              style={styles.composer}
              ref={composerRef}
              onLayout={handleComposerLayout}
            >
              {isLatestVisible && !isAroundMatch ? null : (
                // rises with the composer as its tray opens
                <Animated.View style={[styles.latest, latestStyle]}>
                  <UIPressable
                    accessibilityRole="button"
                    accessibilityLabel={t("chat.latestMessages")}
                    onPress={handleLatestPress}
                    style={styles.latestButton}
                  >
                    <UIGlass radius={22} style={styles.latestGlass}>
                      <Icon
                        name="chevron-down"
                        size={22}
                        uniProps={(theme) => ({ color: theme.colors.white80 })}
                      />
                    </UIGlass>
                  </UIPressable>
                </Animated.View>
              )}
              {!conversation && !isDraft ? (
                // the composer's 44pt field, until the conversation loads
                <UISkeleton height={44} borderRadius={22} />
              ) : conversation && isRequestBlocking ? (
                <ChatRequestBar conversation={conversation} />
              ) : (
                <>
                  {isAnsweringRequest ? (
                    <ChatRequestBar conversation={conversation} />
                  ) : null}
                  {isEmptyChat || isAnsweringRequest ? (
                    <MessageStarters
                      control={control}
                      starters={(isAnsweringRequest
                        ? CHAT_REPLY_STARTERS
                        : CHAT_STARTERS
                      ).map((key) => t(key))}
                      isDisabled={isCreatingRequest || isSendingMessage}
                      onSend={handleStarterPress}
                    />
                  ) : null}
                  <MessageComposer
                    control={control}
                    // a request's first message is text only
                    // and an edit changes the text alone
                    isAttachHidden={isDraft || Boolean(editing)}
                    isSendDisabled={
                      !isMessageValid || isCreatingRequest || isEditingMessage
                    }
                    isSending={isCreatingRequest || isEditingMessage}
                    onSendPress={handleSendPress}
                    // a draft has no conversation to type into yet
                    // an edit changes an old message: the others see no "typing…" for it
                    onTyping={isDraft || editing ? undefined : notifyTyping}
                    onDraftChange={editing ? undefined : handleDraftChange}
                    replyTo={
                      replyTo
                        ? {
                            name: chatStudentName(replyTo.sender, t),
                            text: chatMessageText(replyTo, t),
                          }
                        : undefined
                    }
                    onReplyCancel={handleReplyCancel}
                    editing={editing ? chatMessageText(editing, t) : undefined}
                    onEditCancel={handleEditCancel}
                    onPollPress={handlePollPress}
                    // the API takes events in groups only
                    onEventPress={isGroup ? handleEventPress : undefined}
                    trayHeight={trayHeight}
                  />
                </>
              )}
            </KeyboardStickyView>
          )}
        </View>
        {/* a direct child of UIPage, so the cat centres like every other empty state;
          the keyboard shrinks the area, so the composer riding up on it never covers the message */}
        {/* a draft's messages never load, so it shows the request's rule instead */}
        {!isError &&
        (isDraft || !areMessagesPending) &&
        messages.length === 0 ? (
          <KeyboardAvoidingView
            behavior="padding"
            // search owns the keyboard and the composer stays down, so the cat stays put as well
            enabled={!isSearching && !isSheetOpen}
            pointerEvents="box-none"
            style={styles.empty}
          >
            <View pointerEvents="box-none" style={styles.emptyArea}>
              <UIEmpty
                isScreenCentred
                message={
                  isDraft
                    ? t("chat.requestFirstMessage", { name: title })
                    : t("app.empty")
                }
              />
            </View>
          </KeyboardAvoidingView>
        ) : null}
        <Controller
          control={searchControl}
          name="search"
          render={({ field: { value, onChange } }) => (
            <UISearchOverlay
              isOpen={isSearching}
              value={value}
              onChangeText={onChange}
              onSubmit={handleSearchSubmit}
              onClose={handleSearchBlur}
              placeholder={t("chat.threadSearch")}
              submitLabel={t("topbar.search")}
            />
          )}
        />
        <PollFormSheet
          ref={pollRef}
          conversationId={id}
          onDismiss={handleSheetDismiss}
        />
        <EventFormSheet
          ref={eventRef}
          conversationId={id}
          onDismiss={handleSheetDismiss}
        />
        <ShareToChatSheet
          ref={forwardRef}
          content={{ forwardOfId: forwardedMessageId }}
        />
        <ReactionsSheet
          ref={reactionsRef}
          messageId={reactionsMessageId}
          // the counts follow the thread, so a reaction arriving meanwhile shows on its chip
          reactions={shownChatReactions(
            messages.find(({ id: shownId }) => shownId === reactionsMessageId),
          )}
          emoji={reactionsEmoji}
          onEmojiChange={setReactionsEmoji}
        />
        <PollVotesSheet
          ref={pollVotesRef}
          messageId={pollVotesMessageId}
          poll={
            messages.find(({ id: shownId }) => shownId === pollVotesMessageId)
              ?.poll
          }
          optionId={pollVotesOptionId}
          onOptionChange={setPollVotesOptionId}
        />
        <ReportSheet
          ref={reportRef}
          targetId={reportedMessageId}
          targetType="message"
          onDismiss={handleSheetDismiss}
        />
        {/* over the header and the thread */}
        <MessageMenu />
      </UIPage>
    </BottomSheetModalProvider>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: {
    flex: 1,
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    gap: theme.vs(12),
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    height: theme.vs(44),
  },
  identity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
  },
  who: {
    flex: 1,
    gap: theme.vs(1),
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  statusText: { flexShrink: 1 },
  empty: StyleSheet.absoluteFillObject,
  emptyArea: { flex: 1 },
  // floats over the thread, so it pads itself as the page would
  composer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    // 4pt wider than the messages' 16pt inset, so a bubble's edge does not show beside the glass
    paddingHorizontal: theme.s(12),
    paddingBottom: theme.vs(12),
  },
  // the 44pt send button's size, 8pt over the composer's top edge (a "100%" bottom ignores its padding)
  latest: {
    position: "absolute",
    right: theme.s(12),
    top: -theme.vs(44 + 8),
    width: theme.vs(44),
    height: theme.vs(44),
  },
  latestButton: {
    flex: 1,
  },
  latestGlass: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  // the button's empty edge (44pt around a 20pt arrow) pulled into the inset, so the arrow lines up
  // with the text below
  back: {
    marginLeft: -theme.vs(12),
  },
}));
