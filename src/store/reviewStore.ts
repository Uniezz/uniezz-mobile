import { hasAction, requestReview } from "expo-store-review";
import { createMMKV } from "react-native-mmkv";

const storage = createMMKV({ id: "store-review" });

// asks once for the system's rate-the-app sheet after a REVIEW_ACTIONS action. The OS decides whether
// it shows (iOS caps it at 3 a year)
export async function requestReviewOnce() {
  if (storage.getBoolean("asked")) return;
  try {
    if (!(await hasAction())) return;
    storage.set("asked", true);
    await requestReview();
  } catch {
    // the rating sheet is optional; it must never fail the action it follows
  }
}
