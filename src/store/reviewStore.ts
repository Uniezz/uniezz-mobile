import { hasAction, requestReview } from "expo-store-review";
import { createMMKV } from "react-native-mmkv";
import { REVIEW_MIN_DAYS } from "@/utils/review";

const storage = createMMKV({ id: "store-review" });

// counts the days the app was opened; called each time it comes to the front
export const countActiveDay = () => {
  const today = new Date().toDateString();
  if (storage.getString("lastDay") === today) return;
  storage.set("lastDay", today);
  storage.set("days", (storage.getNumber("days") ?? 0) + 1);
};

// asks once for the system's rate-the-app sheet, from the REVIEW_MIN_DAYS-th day on. The OS decides whether
// it shows (iOS caps it at 3 a year)
export async function requestReviewOnce() {
  if (
    storage.getBoolean("asked") ||
    (storage.getNumber("days") ?? 0) < REVIEW_MIN_DAYS
  )
    return;
  try {
    if (!(await hasAction())) return;
    storage.set("asked", true);
    await requestReview();
  } catch {
    // the rating sheet is optional; it must never fail the screen it follows
  }
}
