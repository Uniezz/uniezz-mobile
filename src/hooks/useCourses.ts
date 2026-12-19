import {
  keepPreviousData,
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Course, CourseFile, CourseFilters } from "@/@types";
import {
  createCourse,
  deleteCourse,
  getCourse,
  getCourses,
  getSimilarCourses,
  deleteMyCourseRating,
  rateCourse,
  updateCourse,
} from "@/api";
import { removeFromLists } from "@/utils";

export function useCourses(
  filters: CourseFilters = {},
  { enabled = true } = {},
) {
  return useInfiniteQuery({
    enabled,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["study", "courses", filters],
    queryFn: ({ pageParam }) => getCourses(filters, pageParam),
    // keeps the current courses on screen while a filter change loads, instead of a skeleton flash
    placeholderData: keepPreviousData,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useCourse(id: string) {
  return useQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["study", "course", id],
    queryFn: () => getCourse(id),
  });
}

// asked before a course is created: the faculty's courses with names like the new one
export function useFindSimilarCourses() {
  const queryClient = useQueryClient();
  return (facultyId: string, name: string) =>
    queryClient.fetchQuery({
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      queryKey: ["study", "similar", facultyId, name],
      queryFn: () => getSimilarCourses(facultyId, name),
    });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "course_create" },
    mutationFn: createCourse,
    // the new course is now one of the similar ones for the next check
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["study", "courses"] }),
        queryClient.invalidateQueries({ queryKey: ["study", "similar"] }),
      ]),
  });
}

// puts a course the API returned into its detail query and every list that holds it
const replaceCourse = (queryClient: QueryClient, course: Course) => {
  queryClient.setQueryData<Course>(["study", "course", course.id], course);
  queryClient.setQueriesData<
    InfiniteData<Awaited<ReturnType<typeof getCourses>>>
  >({ queryKey: ["study", "courses"] }, (data) => {
    if (!data) return data;

    let updated = false;
    const pages = data.pages.map((page) => {
      if (!page.items?.some((item) => item.id === course.id)) {
        return page;
      }

      updated = true;
      return {
        ...page,
        items: page.items.map((item) =>
          item.id === course.id ? course : item,
        ),
      };
    });

    return updated ? { ...data, pages } : data;
  });
};

export function useRateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "course_rate" },
    mutationFn: ({ id, rating }: { id: string; rating: number }) =>
      rating > 0 ? rateCourse({ id, rating }) : deleteMyCourseRating(id),
    onSuccess: (course) => replaceCourse(queryClient, course),
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "course_update" },
    mutationFn: updateCourse,
    onSuccess: (course) => replaceCourse(queryClient, course),
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "course_delete" },
    mutationFn: deleteCourse,
    // the open course page leaves on success, so its own query is left alone instead of refetching a 404
    onSuccess: (_, id) => {
      removeFromLists<Course>(
        queryClient,
        ["study", "courses"],
        (course) => course.id === id,
      );
      removeFromLists<CourseFile>(
        queryClient,
        ["study", "files"],
        (file) => file.courseId === id,
      );
    },
  });
}
