import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useTabBarInset } from "@/hooks";

type MeetupMapBottomProps = {
  children: ReactNode;
};

// holds what floats at the bottom of the map, just above the tab bar; the map beside it stays touchable
export const MeetupMapBottom = ({ children }: MeetupMapBottomProps) => {
  const { tabBarInset, isMeasured } = useTabBarInset();
  if (!isMeasured) return null;

  return (
    <View pointerEvents="box-none" style={styles.bottom(tabBarInset)}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  bottom: (tabBarInset: number) => ({
    position: "absolute",
    left: theme.s(16),
    right: theme.s(16),
    // Android's GlassTabBar floats over the page and is not in the inset, as on the Meet tab
    bottom:
      Platform.OS === "ios"
        ? tabBarInset + theme.vs(8)
        : rt.insets.bottom + theme.vs(80),
  }),
}));
