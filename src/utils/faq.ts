import type { LayoutAnimationConfig } from "react-native";
import type { FaqEntry } from "@/@types";

export const FAQ_PROPOSAL_ERRORS: Record<number, string> = {
  422: "faq.proposalInvalid",
};

export const FAQ_STATUS_LABELS = {
  proposed: "faq.statusProposed",
  published: "faq.statusPublished",
  rejected: "faq.statusRejected",
} as const satisfies Record<FaqEntry["status"], string>;

// FaqItem: the answer opens in 200 ms and closes in 100 ms; the rows below move with it. Written out as
// LayoutAnimation.create(ms, "easeInEaseOut", "opacity") builds it, so utils import no react-native
// value and the API error maps that import this file still load under bun test
const fadeAnimation = (duration: number): LayoutAnimationConfig => ({
  duration,
  create: { type: "easeInEaseOut", property: "opacity" },
  update: { type: "easeInEaseOut" },
  delete: { type: "easeInEaseOut", property: "opacity" },
});
export const FAQ_OPEN_ANIMATION = fadeAnimation(200);
export const FAQ_CLOSE_ANIMATION = fadeAnimation(100);
