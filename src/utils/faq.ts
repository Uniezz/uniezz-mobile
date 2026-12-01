import { LayoutAnimation } from "react-native";
import type { FaqEntry } from "@/@types";

export const FAQ_PROPOSAL_ERRORS: Record<number, string> = {
  422: "faq.proposalInvalid",
};

export const FAQ_STATUS_LABELS = {
  proposed: "faq.statusProposed",
  published: "faq.statusPublished",
  rejected: "faq.statusRejected",
} as const satisfies Record<FaqEntry["status"], string>;

// FaqItem: the answer opens in 200 ms and closes in 100 ms; the rows below move with it
export const FAQ_OPEN_ANIMATION = LayoutAnimation.create(
  200,
  LayoutAnimation.Types.easeInEaseOut,
  LayoutAnimation.Properties.opacity,
);
export const FAQ_CLOSE_ANIMATION = LayoutAnimation.create(
  100,
  LayoutAnimation.Types.easeInEaseOut,
  LayoutAnimation.Properties.opacity,
);
