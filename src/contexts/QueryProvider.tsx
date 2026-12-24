import { useState } from "react";
import { AppState } from "react-native";
import { focusManager, QueryCache, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { usePostHog } from "posthog-react-native";
import { toast } from "sonner-native";
import i18n from "@/internationalization";
import { ApiRequestError } from "@/api";
import {
  apiErrorKey,
  createAnalyticsMutationCache,
  PERSISTED_QUERY_MAX_AGE,
  REVIEW_ACTIONS,
  shouldPersistQuery,
  toastCoinsEarned,
} from "@/utils";
import { requestReviewOnce, queryPersister } from "@/store";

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
    // a first post or chat message is followed once by the store rating sheet
    mutationCache.subscribe((event) => {
      const action = event.mutation?.meta?.analyticsAction;
      if (
        event.type === "updated" &&
        event.action.type === "success" &&
        action &&
        REVIEW_ACTIONS.has(action)
      ) {
        return requestReviewOnce();
      }
    });
    // a write refused with not_verified: a moderator took the verification back, so the profile refetches
    // and the verify card and the gates come back without waiting for it to go stale
    mutationCache.subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "error" &&
        event.action.error instanceof ApiRequestError &&
        event.action.error.translationKey === "verify.required"
      ) {
        queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
        queryClient.invalidateQueries({ queryKey: ["verification", "me"] });
      }
    });
    // a refetch that fails over data already on screen (pull to refresh offline) says so; a first
    // load shows its own error state, and a query with hasOwnError always does
    const queryCache = new QueryCache({
      onError: (error, query) => {
        if (query.state.data !== undefined && !query.meta?.hasOwnError)
          toast.error(i18n.t(apiErrorKey(error)));
      },
    });
    const queryClient = new QueryClient({ mutationCache, queryCache });
    return queryClient;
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
