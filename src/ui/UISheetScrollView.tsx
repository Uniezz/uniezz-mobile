import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import type { ScrollViewProps } from "react-native";

// for a FlashList's renderScrollComponent in a sheet: the list scrolls through the sheet's own scroll view, so
// the list and the sheet's drag work together. FlashList's `data` stays out of it
export const UISheetScrollView = ({
  data: _data,
  children,
  ...props
}: ScrollViewProps & { data?: unknown }) => (
  <BottomSheetScrollView {...props}>{children}</BottomSheetScrollView>
);
