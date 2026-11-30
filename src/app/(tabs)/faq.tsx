import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
} from "react-native";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
} from "react-native-pager-view";
import { StyleSheet } from "react-native-unistyles";
import type { FaqEntry } from "@/@types";
import { FaqList, FaqProposalSheet } from "@/components/faq";
import { useFaqEntries, useMyFaqProposals } from "@/hooks";
import { ProfileButton } from "@/components/profile";
import {
  Icon,
  UICollapsingHeader,
  UIIconButton,
  UIPage,
  UISearchOverlay,
  UISubTabs,
} from "@/ui";
import { HEADER_COMPACT_OFFSET } from "@/utils";

export default function FaqScreen() {
  const { t } = useTranslation();
  // 0: published questions, 1: the student's own proposals; moderation lives on the web only.
  // The tabs and a swipe both change the page
  const [tabIndex, setTabIndex] = useState(0);
  const {
    data: entries,
    isPending: areEntriesPending,
    isError: isEntriesError,
    refetch: refetchEntries,
    fetchNextPage: fetchMoreEntries,
    hasNextPage: hasMoreEntries,
    isFetchingNextPage: isFetchingMoreEntries,
  } = useFaqEntries();
  // loaded with the screen, so switching pages neither waits for it nor refetches it
  const {
    data: proposals,
    isPending: areProposalsPending,
    isError: isProposalsError,
    refetch: refetchProposals,
    fetchNextPage: fetchMoreProposals,
    hasNextPage: hasMoreProposals,
    isFetchingNextPage: isFetchingMoreProposals,
  } = useMyFaqProposals();
  const proposalRef = useRef<BottomSheetModal>(null);
  const pagerRef = useRef<PagerView>(null);
  const scrollOffsets = useRef<number[]>([0, 0]);
  const [search, setSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // the header floats over the pages; they start below it and turn it compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);

  // shortcut: search filters only the loaded pages; use a server query once GET /faq takes one
  const needle = search.trim().toLowerCase();
  const visibleOf = (pages: { items?: FaqEntry[] | null }[] | undefined) => {
    const entries = pages?.flatMap((page) => page.items ?? []) ?? [];
    return needle
      ? entries.filter((entry) =>
          `${entry.question} ${entry.answer}`.toLowerCase().includes(needle),
        )
      : entries;
  };

  const handlePageScroll =
    (index: number) => (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = event.nativeEvent.contentOffset.y;
      scrollOffsets.current[index] = offset;
      if (index === tabIndex) {
        setIsHeaderCompact(offset > HEADER_COMPACT_OFFSET);
      }
    };
  const handleAllScroll = handlePageScroll(0);
  const handleMineScroll = handlePageScroll(1);
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handlePageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    setTabIndex(index);
    setIsHeaderCompact(
      (scrollOffsets.current[index] ?? 0) > HEADER_COMPACT_OFFSET,
    );
  };
  const handleTabPress = (index: number) => pagerRef.current?.setPage(index);
  // the search field only exists while the keyboard is up; blurring it closes it
  const handleSearchPress = () => setIsSearching(true);
  const handleSearchClose = () => setIsSearching(false);
  const handleAskPress = () => proposalRef.current?.present();
  const handleAllEndReached = () => {
    if (hasMoreEntries && !isFetchingMoreEntries) return fetchMoreEntries();
  };
  const handleMineEndReached = () => {
    if (hasMoreProposals && !isFetchingMoreProposals)
      return fetchMoreProposals();
  };

  const headerActions = (
    <>
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("topbar.search")}
        onPress={handleSearchPress}
      >
        <Icon name="search" size={18} />
      </UIIconButton>
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("faq.propose")}
        onPress={handleAskPress}
      >
        <Icon name="message-circle-plus" size={18} />
      </UIIconButton>
      <ProfileButton />
    </>
  );

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("tabs.faq")}
        isCompact={isHeaderCompact}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      >
        <UISubTabs
          items={[t("faq.allQuestions"), t("faq.myProposals")]}
          selectedItemIndex={tabIndex}
          onPress={handleTabPress}
        />
      </UICollapsingHeader>
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={0}
        onPageSelected={handlePageSelected}
      >
        <View key="all" style={styles.pager}>
          <FaqList
            entries={visibleOf(entries?.pages)}
            isPending={areEntriesPending}
            isError={isEntriesError}
            isFetchingNextPage={isFetchingMoreEntries}
            onRefresh={refetchEntries}
            onEndReached={handleAllEndReached}
            emptyMessage={t("faq.empty")}
            headerHeight={headerHeight}
            onScroll={handleAllScroll}
          />
        </View>
        <View key="mine" style={styles.pager}>
          <FaqList
            entries={visibleOf(proposals?.pages)}
            isPending={areProposalsPending}
            isError={isProposalsError}
            isFetchingNextPage={isFetchingMoreProposals}
            onRefresh={refetchProposals}
            onEndReached={handleMineEndReached}
            hasStatus
            emptyMessage={t("faq.noProposals")}
            headerHeight={headerHeight}
            onScroll={handleMineScroll}
          />
        </View>
      </PagerView>
      <UISearchOverlay
        isOpen={isSearching}
        value={search}
        onChangeText={setSearch}
        onSubmit={Keyboard.dismiss}
        onClose={handleSearchClose}
        placeholder={t("faq.search")}
        submitLabel={t("topbar.search")}
      />
      <FaqProposalSheet ref={proposalRef} />
    </UIPage>
  );
}

const styles = StyleSheet.create({
  pager: { flex: 1 },
});
