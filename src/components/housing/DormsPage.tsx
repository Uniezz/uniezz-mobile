import { router } from "expo-router";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { Dorm } from "@/@types";
import { StudyList, StudyRowSkeleton } from "@/components/study";
import { useDorms } from "@/hooks";
import { DormRow } from "./DormRow";

type DormsPageProps = {
  universityId?: string;
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

// the Nauka tab's dorms, by name; every dorm shows, a picked university narrows them to its own
export function DormsPage({
  universityId,
  headerHeight,
  onScroll,
}: DormsPageProps) {
  const {
    data,
    isPending,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useDorms(universityId);
  const dorms = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const handleDormPress = (dorm: Dorm) => router.push(`/dorm/${dorm.id}`);
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRefresh = () => refetch();
  const renderSkeleton = (count: number) => (
    <StudyRowSkeleton count={count} kind="professor" />
  );
  const renderDorm = (dorm: Dorm) => (
    <DormRow dorm={dorm} onPress={handleDormPress} />
  );

  return (
    <StudyList
      items={dorms}
      renderSkeleton={renderSkeleton}
      renderItem={renderDorm}
      isPending={isPending}
      isError={isError}
      isFetchingNextPage={isFetchingNextPage}
      onRefresh={handleRefresh}
      onEndReached={handleEndReached}
      headerHeight={headerHeight}
      onScroll={onScroll}
    />
  );
}
