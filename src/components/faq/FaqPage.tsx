import { useTranslation } from "react-i18next";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { FaqEntry } from "@/@types";
import { useFaqEntries, useMyFaqProposals } from "@/hooks";
import { FaqList } from "./FaqList";

type FaqPageProps = {
  /** 0: published questions, 1: the student's own proposals; moderation lives on the web only */
  tabIndex: number;
  /** the submitted search */
  query: string;
  /** the header's height with the FAQ tabs pinned under it */
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

export function FaqPage({
  tabIndex,
  query,
  headerHeight,
  onScroll,
}: FaqPageProps) {
  const { t } = useTranslation();
  const {
    data: entries,
    isPending: areEntriesPending,
    isError: isEntriesError,
    refetch: refetchEntries,
    fetchNextPage: fetchMoreEntries,
    hasNextPage: hasMoreEntries,
    isFetchingNextPage: isFetchingMoreEntries,
  } = useFaqEntries();
  // loaded with the page, so switching to it neither waits for it nor refetches it
  const {
    data: proposals,
    isPending: areProposalsPending,
    isError: isProposalsError,
    refetch: refetchProposals,
    fetchNextPage: fetchMoreProposals,
    hasNextPage: hasMoreProposals,
    isFetchingNextPage: isFetchingMoreProposals,
  } = useMyFaqProposals();

  // shortcut: search filters only the loaded pages; use a server query once GET /faq takes one
  const needle = query.trim().toLowerCase();
  const visibleOf = (pages: { items?: FaqEntry[] | null }[] | undefined) => {
    const items = pages?.flatMap((page) => page.items ?? []) ?? [];
    return needle
      ? items.filter((entry) =>
          `${entry.question} ${entry.answer}`.toLowerCase().includes(needle),
        )
      : items;
  };
  const handleAllEndReached = () => {
    if (hasMoreEntries && !isFetchingMoreEntries) return fetchMoreEntries();
  };
  const handleMineEndReached = () => {
    if (hasMoreProposals && !isFetchingMoreProposals)
      return fetchMoreProposals();
  };

  // no inner pager: a swipe already moves between the study pages
  return tabIndex === 0 ? (
    <FaqList
      key="all"
      entries={visibleOf(entries?.pages)}
      isPending={areEntriesPending}
      isError={isEntriesError}
      isFetchingNextPage={isFetchingMoreEntries}
      onRefresh={refetchEntries}
      onEndReached={handleAllEndReached}
      emptyMessage={t("faq.empty")}
      headerHeight={headerHeight}
      onScroll={onScroll}
    />
  ) : (
    <FaqList
      key="mine"
      entries={visibleOf(proposals?.pages)}
      isPending={areProposalsPending}
      isError={isProposalsError}
      isFetchingNextPage={isFetchingMoreProposals}
      onRefresh={refetchProposals}
      onEndReached={handleMineEndReached}
      hasStatus
      emptyMessage={t("faq.noProposals")}
      headerHeight={headerHeight}
      onScroll={onScroll}
    />
  );
}
