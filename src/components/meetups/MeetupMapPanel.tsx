import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { MeetupMapBottom } from "./MeetupMapBottom";

type MeetupMapPanelProps = {
  children: ReactNode;
};

// a panel over the map, above the tab bar
export const MeetupMapPanel = ({ children }: MeetupMapPanelProps) => (
  <MeetupMapBottom>
    <View style={styles.panel}>{children}</View>
  </MeetupMapBottom>
);

const styles = StyleSheet.create((theme) => ({
  panel: {
    gap: theme.vs(16),
    padding: theme.vs(16),
    borderRadius: theme.vs(28),
    // the same as the cards that open over the map
    backgroundColor: theme.colors.surface,
  },
}));
