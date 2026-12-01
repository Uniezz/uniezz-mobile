import { MutationCache } from "@tanstack/react-query";
import type PostHog from "posthog-react-native";
import type { ActionOutcome, ActionProperties } from "@/@types";

export function captureAction(
  posthog: Pick<PostHog, "capture">,
  action: string,
  outcome: ActionOutcome,
  properties?: ActionProperties,
): void {
  try {
    posthog.capture(`${action}_${outcome}`, properties);
  } catch {
    // Analytics must never interrupt the user's action.
  }
}

export function createAnalyticsMutationCache(
  posthog: Pick<PostHog, "capture">,
): MutationCache {
  return new MutationCache({
    onMutate: (_, mutation) => {
      captureAction(
        posthog,
        mutation.meta?.analyticsAction ?? "mutation",
        "attempted",
      );
    },
    // how long it ran, to see slow actions such as a photo send (UNI-318)
    onSuccess: (_, __, ___, mutation) => {
      captureAction(
        posthog,
        mutation.meta?.analyticsAction ?? "mutation",
        "succeeded",
        { durationMs: Date.now() - mutation.state.submittedAt },
      );
    },
    onError: (_, __, ___, mutation) => {
      captureAction(
        posthog,
        mutation.meta?.analyticsAction ?? "mutation",
        "failed",
        { durationMs: Date.now() - mutation.state.submittedAt },
      );
    },
  });
}
