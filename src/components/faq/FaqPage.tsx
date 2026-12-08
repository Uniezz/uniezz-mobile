import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { FaqEntry } from "@/@types";
import { StudyList } from "@/components/study";
import { useFaqEntries } from "@/hooks";
import { FaqItem } from "./FaqItem";
import { FaqItemSkeleton } from "./FaqItemSkeleton";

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

  const renderEntry = (entry: FaqEntry) => (
    <View style={styles.cell}>
      <FaqItem entry={entry} />
    </View>
  );
  const renderSkeleton = (count: number) => <FaqItemSkeleton count={count} />;

  return (
    <StudyList
      items={entries}
      renderItem={renderEntry}
      renderSkeleton={renderSkeleton}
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

const styles = StyleSheet.create((theme) => ({
  cell: { paddingBottom: theme.vs(8) },
}));
