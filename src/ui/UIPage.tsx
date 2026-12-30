import { ReactNode } from "react";
import { View, ViewProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

type UIPageProps = {
  children?: ReactNode;
} & ViewProps;

export const UIPage = ({ children, style, ...props }: UIPageProps) => {
  return (
    <View style={[styles.page, style]} {...props}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  page: {
    flex: 1,
    // keeps a pinned header's zIndex inside the page, so it never covers the screen's sheets
    isolation: "isolate",
    backgroundColor: theme.colors.ink,
    paddingTop: rt.insets.top,
    paddingBottom: rt.insets.bottom,
  },
}));
