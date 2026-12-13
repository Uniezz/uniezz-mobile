import { Portal } from "@gorhom/portal";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISheetActions, type UISheetActionsProps } from "./UISheetActions";
import { SHEET_FOOTER_FADE, SHEET_FOOTER_HOST } from "@/utils";

// a sheet's buttons, drawn by a page of a form sheet but shown in the sheet's footer, which stays above
// the keyboard while the page scrolls
export const UISheetFooter = (props: UISheetActionsProps) => (
  <Portal hostName={SHEET_FOOTER_HOST}>
    <View style={styles.footer}>
      <UISheetActions {...props} />
    </View>
  </Portal>
);

const styles = StyleSheet.create((theme, rt) => ({
  // fades the scrolled form out behind the button
  footer: {
    paddingHorizontal: theme.s(8),
    paddingTop: theme.vs(SHEET_FOOTER_FADE),
    // the fill runs on under the home indicator inset, so fields scrolled below the button stay hidden
    paddingBottom: theme.vs(12) + rt.insets.bottom,
    marginBottom: -rt.insets.bottom,
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.surface0}, ${theme.colors.surface} 40%)`,
  },
}));
