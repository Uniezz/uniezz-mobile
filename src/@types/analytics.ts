import type { UploadTimings } from "./media";
import "@tanstack/react-query";

export type ActionOutcome =
  "attempted" | "succeeded" | "failed" | "cancelled" | "validation_failed";

export type ActionProperties = {
  storage?: "local";
  durationMs?: number;
} & Partial<UploadTimings> & { photos?: number; sendMs?: number };

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { analyticsAction: string };
  }
}
