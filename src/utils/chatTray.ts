import { Easing } from "react-native-reanimated";

// the composer's action strip, its row of attachments and its reply or edit bar opening or folding back.
// Quick from the first frame: the default ease-in-out sat almost still for a third of its time
export const CHAT_TRAY_TIMING = {
  duration: 200,
  easing: Easing.out(Easing.cubic),
};
