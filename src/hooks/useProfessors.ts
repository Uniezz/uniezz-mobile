import {
  keepPreviousData,
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  deleteMyProfessorReview,
  getProfessor,
  getProfessorReviews,
  getProfessors,
  deleteMyProfessorRating,
  rateProfessor,
  reviewProfessor,
} from "@/api";
import { toSearchQuery } from "@/utils";

export function useProfessors(universityId?: string, search = "") {
  const query = toSearchQuery(search);
  return useInfiniteQuery({
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    queryKey: ["study", "professors", universityId, query],
    queryFn: ({ pageParam }) => getProfessors(universityId, pageParam, query),
    // keeps the current lecturers on screen while a filter or search loads, instead of a skeleton flash
    placeholderData: keepPreviousData,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useRateProfessor() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "professor_rate" },
    mutationFn: ({ id, rating }: { id: string; rating: number }) =>
      rating > 0 ? rateProfessor({ id, rating }) : deleteMyProfessorRating(id),
    onSuccess: (professor) => {
      queryClient.setQueryData(["study", "professor", professor.id], professor);
      queryClient.setQueriesData<
        InfiniteData<Awaited<ReturnType<typeof getProfessors>>>
      >(
        { queryKey: ["study", "professors"] },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => {
              if (!page.items?.some((item) => item.id === professor.id)) {
                return page;
              }

              return {
                ...page,
                items: page.items.map((item) =>
                  item.id === professor.id ? professor : item,
                ),
              };
            }),
          },
      );
    },
  });
}

// the professor page's header; not under ["study", "professors"], which holds list pages
export function useProfessor(id: string) {
  return useQuery({
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    queryKey: ["study", "professor", id],
    queryFn: () => getProfessor(id),
  });
}

// not under ["study", "professors"]: useRateProfessor patches every query there as a professor page
export function useProfessorReviews(id: string) {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    queryKey: ["study", "professor-reviews", id],
    queryFn: ({ pageParam }) => getProfessorReviews(id, pageParam),
    enabled: id !== "",
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

// writing again replaces the student's review, so the list refetches rather than adding a row
export function useReviewProfessor(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "professor_review" },
    mutationFn: (content: string) => reviewProfessor({ id, content }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["study", "professor-reviews", id],
      }),
  });
}

export function useDeleteMyProfessorReview(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "professor_review_delete" },
    mutationFn: () => deleteMyProfessorReview(id),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["study", "professor-reviews", id],
      }),
  });
}
