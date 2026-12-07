import { router } from "expo-router";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { Course } from "@/@types";
import { useCourses } from "@/hooks";
import { toSearchQuery } from "@/utils";
import { StudyList } from "./StudyList";
import { StudyRow } from "./StudyRow";

type CoursesPageProps = {
  query: string;
  universityId?: string;
  facultyId?: string;
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

export function CoursesPage({
  query,
  universityId,
  facultyId,
  headerHeight,
  onScroll,
}: CoursesPageProps) {
  const {
    data,
    isPending,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useCourses({
    universityId,
    facultyId,
    q: toSearchQuery(query),
  });
  const courses = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRefresh = () => refetch();
  const renderCourse = (course: Course) => {
    const handlePress = () => router.push(`/course/${course.id}`);
    return (
      <StudyRow
        id={course.id}
        title={course.name}
        subtitle={course.faculty}
        universityId={course.universityId}
        difficulty={course.difficulty}
        rating={course.ratingAverage}
        ratingCount={course.ratingCount}
        myRating={course.myRating ?? 0}
        onPress={handlePress}
      />
    );
  };

  return (
    <StudyList
      items={courses}
      renderItem={renderCourse}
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
