import { Platform } from "react-native";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// inside a tab the bottom inset is the native tab bar's real height, which Display Zoom makes taller.
// Its first frame still holds the window's inset: what stands on the bar waits for isMeasured instead of jumping up
export function useTabBarInset() {
  const { bottom } = useSafeAreaInsets();
  const isMeasured =
    Platform.OS !== "ios" ||
    bottom > (initialWindowMetrics?.insets.bottom ?? 0);
  return { tabBarInset: bottom, isMeasured };
}
