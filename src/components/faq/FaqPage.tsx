import { useTranslation } from "react-i18next";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useFaqEntries } from "@/hooks";
import { FaqList } from "./FaqList";

type FaqPageProps = {
  /** the submitted search */
  query: string;
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

// the published questions and the student's own pending ones, marked; moderation lives on the web only
export function FaqPage({ query, headerHeight, onScroll }: FaqPageProps) {
  const { t } = useTranslation();
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFaqEntries(query);
  const entries = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  return (
    <FaqList
      entries={entries}
      isPending={isPending}
      isError={isError}
      isFetchingNextPage={isFetchingNextPage}
      onRefresh={refetch}
      onEndReached={handleEndReached}
      emptyMessage={t("faq.empty")}
      headerHeight={headerHeight}
      onScroll={onScroll}
    />
  );
}
