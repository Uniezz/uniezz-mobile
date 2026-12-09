import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { ProfileButton } from "@/components/profile";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FlashList } from "@shopify/flash-list";
import { Keyboard, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiConversation, ChatRowSwipe, SearchFormValues } from "@/@types";
import { useChatConversations, useChatRequests } from "@/hooks";
import { listSearchSchema } from "@/schemas";
import { formatCompactCount, toSearchQuery } from "@/utils";
import { ChatSettingsSheet } from "./ChatSettingsSheet";
import { ConnectionAvatarList } from "./ConnectionAvatarList";
import { ConversationRow } from "./ConversationRow";
import {
  Icon,
  UIEmpty,
  UIIconButton,
  UIQueryError,
  UISearchOverlay,
  UISubTabs,
  UIText,
  UISkeletonRow,
} from "@/ui";

const FILTERS = [
  ["all", "app.all"],
  ["groups", "app.groups"],
  ["requests", "chat.requestsTab"],
] as const;

type ConversationListProps = {
  conversations: ApiConversation[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
};

export function ConversationList({
  conversations,
  isPending,
  isError,
  onRetry,
  refreshing,
  onRefresh,
  onEndReached,
  onOpen,
  onCreate,
}: ConversationListProps) {
  const { t } = useTranslation();
  // the row whose Delete is showing: one at a time, and a tap on any row closes it instead of opening a chat
  const [swipe, setSwipe] = useState<ChatRowSwipe>();
  const handleSwipeOpen = (next: ChatRowSwipe) => {
    if (swipe && swipe.id !== next.id) swipe.close();
    setSwipe(next);
  };
  // a row closing because another opened leaves the new one in place
  const handleSwipeClose = (id: string) =>
    setSwipe((current) => (current?.id === id ? undefined : current));
  const handleSwipeDismiss = () => swipe?.close();
  const { control: searchControl, handleSubmit: handleSearchFormSubmit } =
    useForm<SearchFormValues>({
      resolver: zodResolver(listSearchSchema),
      defaultValues: { search: "" },
    });
  // the list filters by `query`, applied only on submit as in the feed; the search form holds the text being typed
  const [query, setQuery] = useState("");
  const handleSearchSubmit = handleSearchFormSubmit(
    ({ search }) => {
      setQuery(search);
      Keyboard.dismiss();
    },
    // the API matches only words of 3+ letters; the overlay stays open to fix the text
    ({ search: field }) => {
      if (field?.message) toast.error(t(field.message));
    },
  );
  // the search field only exists while the keyboard is up; blurring it closes it, the filter stays
  const [isSearching, setIsSearching] = useState(false);
  const handleSearchPress = () => setIsSearching(true);
  const settingsRef = useRef<BottomSheetModal>(null);
  const handleSettingsPress = () => settingsRef.current?.present();
  const handleSearchClose = () => setIsSearching(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const handleFilterPress = (index: number) =>
    setFilter(FILTERS[index]?.[0] ?? "all");
  // a search runs on the server; without one these share the caches of the whole lists
  const isSearch = Boolean(toSearchQuery(query));
  const {
    data: searchPages,
    isPending: isSearchPending,
    isError: isSearchError,
    refetch: refetchSearch,
    fetchNextPage: fetchMoreFound,
    hasNextPage: hasMoreFound,
    isFetchingNextPage: isFetchingFound,
  } = useChatConversations(query);
  const shownConversations = isSearch
    ? (searchPages?.pages.flatMap((page) => page.items ?? []) ?? [])
    : conversations;
  const areConversationsPending = isSearch ? isSearchPending : isPending;
  const isConversationsError = isSearch ? isSearchError : isError;
  const handleConversationsRetry = isSearch ? refetchSearch : onRetry;
  const handleConversationsEndReached = () => {
    if (!isSearch) return onEndReached();
    if (hasMoreFound && !isFetchingFound) return fetchMoreFound();
  };
  // the groups tab asks the server for groups only, so it shows them all without loading every chat
  const {
    data: groupPages,
    isPending: areGroupsPending,
    isError: isGroupsError,
    refetch: refetchGroups,
    fetchNextPage: fetchMoreGroups,
    hasNextPage: hasMoreGroups,
    isFetchingNextPage: isFetchingGroups,
  } = useChatConversations(query, "group");
  const groups = groupPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const [areGroupsRefreshing, setAreGroupsRefreshing] = useState(false);
  const handleGroupsRefresh = () => {
    setAreGroupsRefreshing(true);
    return refetchGroups().finally(() => setAreGroupsRefreshing(false));
  };
  const handleGroupsEndReached = () => {
    if (hasMoreGroups && !isFetchingGroups) return fetchMoreGroups();
  };
  // message requests stay out of the chat list; their tab reads them from their own endpoint.
  // The badge counts every request, the list only those the search finds
  const { data: allRequestPages, hasNextPage: hasMoreAllRequests } =
    useChatRequests();
  const allRequests =
    allRequestPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const {
    data: requestPages,
    isPending: areRequestsPending,
    isError: isRequestsError,
    refetch: refetchRequests,
    fetchNextPage: fetchNextRequests,
    hasNextPage: hasMoreRequests,
    isFetchingNextPage: isFetchingRequests,
  } = useChatRequests(query);
  const requests =
    requestPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const isRequests = filter === "requests";
  const [areRequestsRefreshing, setAreRequestsRefreshing] = useState(false);
  const handleRequestsRefresh = () => {
    setAreRequestsRefreshing(true);
    return refetchRequests().finally(() => setAreRequestsRefreshing(false));
  };
  const handleRequestsEndReached = () => {
    if (hasMoreRequests && !isFetchingRequests) return fetchNextRequests();
  };
  // counts the loaded pages only; the API has no request total
  const requestsBadge = allRequests.length
    ? `${formatCompactCount(allRequests.length)}${hasMoreAllRequests ? "+" : ""}`
    : undefined;
  // each tab's list reads its own query
  const tabList = (tab: (typeof FILTERS)[number][0]) =>
    ({
      all: {
        items: shownConversations,
        isPending: areConversationsPending,
        isError: isConversationsError,
        onRetry: handleConversationsRetry,
        refreshing,
        onRefresh,
        onEndReached: handleConversationsEndReached,
      },
      groups: {
        items: groups,
        isPending: areGroupsPending,
        isError: isGroupsError,
        onRetry: refetchGroups,
        refreshing: areGroupsRefreshing,
        onRefresh: handleGroupsRefresh,
        onEndReached: handleGroupsEndReached,
      },
      requests: {
        items: requests,
        isPending: areRequestsPending,
        isError: isRequestsError,
        onRetry: refetchRequests,
        refreshing: areRequestsRefreshing,
        onRefresh: handleRequestsRefresh,
        onEndReached: handleRequestsEndReached,
      },
    })[tab];
  const shownList = tabList(filter);
  return (
    <>
      <View style={styles.page}>
        <View style={styles.header}>
          <UIText size="xl" weight="bold" style={styles.title}>
            {t("tabs.chat")}
          </UIText>
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("topbar.search")}
            onPress={handleSearchPress}
          >
            <Icon name="search" size={20} />
          </UIIconButton>
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("chat.whoCanMessage")}
            onPress={handleSettingsPress}
          >
            <Icon name="settings" size={20} />
          </UIIconButton>
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("app.createGroup")}
            onPress={onCreate}
          >
            <Icon name="square-pen" size={20} />
          </UIIconButton>
          <ProfileButton />
        </View>
        <View style={styles.filters}>
          <UISubTabs
            items={FILTERS.map(([, label]) => t(label))}
            badges={FILTERS.map(([value]) =>
              value === "requests" ? requestsBadge : undefined,
            )}
            selectedItemIndex={FILTERS.findIndex(([value]) => value === filter)}
            onPress={handleFilterPress}
          />
        </View>
        {/* the people you matched with, a chat with each a tap away; a long press removes one */}
        <ConnectionAvatarList />
        {/* a list per tab, all kept mounted and stacked: a row's swipe is heavy to mount, so switching
            tabs only shows another list instead of mounting every row again */}
        <View style={styles.lists}>
          {FILTERS.map(([tab]) => {
            const list = tabList(tab);
            return (
              <FlashList
                key={tab}
                maintainVisibleContentPosition={{ disabled: true }}
                style={styles.list(tab === filter)}
                // the other tabs' lists stay mounted underneath: a screen reader skips them
                accessibilityElementsHidden={tab !== filter}
                importantForAccessibility={
                  tab === filter ? "auto" : "no-hide-descendants"
                }
                contentContainerStyle={styles.listContent}
                data={list.items}
                extraData={swipe !== undefined}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                refreshing={list.refreshing}
                onRefresh={list.onRefresh}
                onEndReached={list.onEndReached}
                ListEmptyComponent={
                  list.isPending ? (
                    <View style={styles.inset}>
                      <UISkeletonRow avatarSize="lg" count={8} />
                    </View>
                  ) : list.isError ? (
                    <View style={styles.inset}>
                      <UIQueryError
                        message={t("apiState.error")}
                        onRetry={list.onRetry}
                      />
                    </View>
                  ) : null
                }
                renderItem={({ item }) => (
                  <ConversationRow
                    conversation={item}
                    onOpen={onOpen}
                    canDelete={tab !== "requests"}
                    isSwipeShown={swipe !== undefined}
                    onSwipeOpen={handleSwipeOpen}
                    onSwipeClose={handleSwipeClose}
                    onSwipeDismiss={handleSwipeDismiss}
                  />
                )}
              />
            );
          })}
        </View>
      </View>
      {/* beside the list, not inside it, so the cat centres on the screen like every other empty state */}
      {!shownList.isPending &&
      !shownList.isError &&
      shownList.items.length === 0 ? (
        <UIEmpty
          isScreenCentred
          message={t(isRequests ? "chat.noRequests" : "app.empty")}
        />
      ) : null}
      <ChatSettingsSheet ref={settingsRef} />
      <Controller
        control={searchControl}
        name="search"
        render={({ field: { value, onChange } }) => (
          <UISearchOverlay
            isOpen={isSearching}
            value={value}
            onChangeText={onChange}
            onSubmit={handleSearchSubmit}
            onClose={handleSearchClose}
            placeholder={t("app.searchConversations")}
            submitLabel={t("topbar.search")}
          />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  // the tab's padded content; the empty cat sits outside it, directly on UIPage
  page: {
    flex: 1,
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(4),
    gap: theme.vs(16),
  },
  // matches UICollapsingHeader without a subtitle: the title centred on the buttons
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  title: {
    flex: 1,
    lineHeight: theme.vs(36),
  },
  // the tabs run edge to edge, 12pt under the title row, as in UICollapsingHeader
  filters: {
    marginHorizontal: -theme.s(16),
    marginTop: -theme.vs(4),
  },
  // edge to edge, so a row's swipe blocks reach the screen's edge; each row pads itself
  lists: {
    flex: 1,
    marginHorizontal: -theme.s(16),
  },
  // the page's side padding, for what the list shows without rows
  inset: {
    paddingHorizontal: theme.s(16),
  },
  // the other tabs' lists stay laid out underneath, hidden and untouchable
  list: (isActive: boolean) => ({
    ...StyleSheet.absoluteFillObject,
    opacity: isActive ? 1 : 0,
    pointerEvents: isActive ? "auto" : "none",
  }),
  // keeps the last row clear of the tab bar
  listContent: {
    paddingBottom: theme.vs(110),
  },
}));
