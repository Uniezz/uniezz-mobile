import type { CatalogueProgramme } from "@/@types";
import { PERSISTED_QUERY_MAX_AGE } from "@/utils";
import { getCatalogueProgrammes, getUniversities } from "@/api";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";

// changes about once a semester: kept a day, and saved between launches
export function useUniversities() {
  return useQuery({
    staleTime: 24 * 60 * 60_000,
    gcTime: PERSISTED_QUERY_MAX_AGE,
    // a new key, so a list saved on the phone before DOCUMENT universities were included is not shown for a day
    queryKey: ["universities", "withDocument"],
    queryFn: getUniversities,
  });
}

// the programmes a student picks theirs from; the catalogue changes only with an import
export function useCatalogueProgrammes(
  universityId: string,
  q: string | undefined,
  level: CatalogueProgramme["level"] | undefined,
) {
  return useInfiniteQuery({
    enabled: Boolean(universityId),
    staleTime: 60 * 60_000,
    gcTime: 2 * 60 * 60_000,
    queryKey: ["catalogue-programmes", universityId, q, level],
    // searched as the student types: the last matches stay on screen until the new ones arrive
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) =>
      getCatalogueProgrammes(universityId, q, level, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
