import { getCatalogueProgrammes, getUniversities } from "@/api";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

export function useUniversities() {
  return useQuery({
    staleTime: 60 * 60_000,
    gcTime: 2 * 60 * 60_000,
    queryKey: ["universities"],
    queryFn: getUniversities,
  });
}

// the programmes a student picks theirs from; the catalogue changes only with an import
export function useCatalogueProgrammes(
  universityId: string,
  q: string | undefined,
) {
  return useInfiniteQuery({
    enabled: Boolean(universityId),
    staleTime: 60 * 60_000,
    gcTime: 2 * 60 * 60_000,
    queryKey: ["catalogue-programmes", universityId, q],
    queryFn: ({ pageParam }) =>
      getCatalogueProgrammes(universityId, q, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
