import { createMMKV } from "react-native-mmkv";

const storage = createMMKV({ id: "discover-swipe-hint" });

// the discover card nudges itself once per install, so the student sees it swipes
export const hasSeenSwipeHint = () => storage.getBoolean("seen") === true;
export const markSwipeHintSeen = () => storage.set("seen", true);
