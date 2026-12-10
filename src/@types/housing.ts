import type { components } from "./schema";

export type Dorm = components["schemas"]["Dorm"];
export type DormPhoto = components["schemas"]["DormPhoto"];
export type DormReview = components["schemas"]["DormReview"];
export type DormGoogleReview = components["schemas"]["GoogleReview"];
export type ReviewDormInput = components["schemas"]["ReviewDormInputBody"];
// a student's review of a dorm: the stars and an optional text
export type DormReviewFormValues = { rating: number; content: string };
// one row of a dorm page's list: a student's review, then the Google section's heading and its reviews
export type DormPageRow =
  | { type: "review"; review: DormReview }
  | { type: "googleHeading" }
  | { type: "google"; review: DormGoogleReview };
