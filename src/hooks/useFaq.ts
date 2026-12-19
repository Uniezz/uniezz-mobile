import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { createFaqProposal, getFaqEntries } from "@/api";
import { LANGUAGES } from "@/store/languageStore";
import { toSearchQuery } from "@/utils";

// `search` runs on the server; blank (or only short words) is the whole FAQ
export function useFaqEntries(search = "") {
  const { i18n } = useTranslation();
  // the language is in the key, so switching it loads the FAQ in the new one
  const lang = LANGUAGES.find((code) => code === i18n.language) ?? "pl";
  const q = toSearchQuery(search);
  return useInfiniteQuery({
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    queryKey: ["faq", "entries", lang, q],
    queryFn: ({ pageParam }) => getFaqEntries(lang, q, pageParam),
    // keeps the current answers on screen while a search loads, instead of a skeleton flash
    placeholderData: keepPreviousData,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

// the FAQ list carries the student's own pending proposals, so a new one shows there at once
export function useCreateFaqProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "faq_propose" },
    mutationFn: createFaqProposal,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["faq", "entries"] }),
  });
}
