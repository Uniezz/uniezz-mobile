import type { ReactNode } from "react";
import { Platform } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import { useTabBarInset } from "@/hooks";
import {
  MEETUP_BOTTOM_ENTER,
  MEETUP_BOTTOM_SHOWN,
  MEETUP_BOTTOM_START,
} from "@/utils";

type MeetupMapBottomProps = {
  children: ReactNode;
};

// holds what floats at the bottom of the map, just above the tab bar; the map beside it stays touchable
export const MeetupMapBottom = ({ children }: MeetupMapBottomProps) => {
  const { tabBarInset, isMeasured } = useTabBarInset();
  if (!isMeasured) return null;

  return (
    <EaseView
      pointerEvents="box-none"
      initialAnimate={MEETUP_BOTTOM_START}
      animate={MEETUP_BOTTOM_SHOWN}
      transition={MEETUP_BOTTOM_ENTER}
      style={styles.bottom(tabBarInset)}
    >
      {children}
    </EaseView>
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
