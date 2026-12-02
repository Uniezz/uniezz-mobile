import { useState } from "react";
import { AppState } from "react-native";
import { focusManager, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { usePostHog } from "posthog-react-native";
import {
  createAnalyticsMutationCache,
  PERSISTED_QUERY_MAX_AGE,
  REVIEW_ACTIONS,
  shouldPersistQuery,
  toastCoinsEarned,
} from "@/utils";
import { countActionForReview, queryPersister } from "@/store";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const posthog = usePostHog();
  const [queryClient] = useState(() => {
    // React Native has no window focus: returning from the background refetches stale data, e.g. a post made on the web
    focusManager.setEventListener((handleFocus) => {
      const subscription = AppState.addEventListener("change", (state) =>
        handleFocus(state === "active"),
      );
      return () => subscription.remove();
    });
    const mutationCache = createAnalyticsMutationCache(posthog);
    // one place for the "+N coins" toast, whichever mutation paid them;
    // PostHog reads its cached flags synchronously, so the latest value is right here
    mutationCache.subscribe((event) => {
      if (posthog.getFeatureFlag("coins") === false) return;
      if (event.type === "updated" && event.action.type === "success") {
        toastCoinsEarned(event.action.data);
      }
    });
    // what a student does on purpose counts toward asking once for a store rating
    mutationCache.subscribe((event) => {
      const action = event.mutation?.meta?.analyticsAction;
      if (
        event.type === "updated" &&
        event.action.type === "success" &&
        action &&
        REVIEW_ACTIONS.has(action)
      ) {
        return countActionForReview();
      }
    });
    return new QueryClient({ mutationCache });
  });

  // a few queries are kept between launches, so those screens open at once; a new build or update
  // drops the saved cache, as its data may have a different shape
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: PERSISTED_QUERY_MAX_AGE,
        buster: `${Constants.expoConfig?.version}-${Updates.updateId ?? "embedded"}`,
        dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
