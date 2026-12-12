import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIPressable, UIText } from "@/ui";

type AudienceOptionProps = {
  selected: boolean;
  onPress: () => void;
  icon: ReactNode;
  title: string;
};

export const AudienceOption = ({
  selected,
  onPress,
  icon,
  title,
}: AudienceOptionProps) => (
  <UIPressable
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    onPress={onPress}
    style={styles.option(selected)}
  >
    {icon}
    <UIText weight="semibold" style={styles.title}>
      {title}
    </UIText>
    <View style={styles.radio(selected)}>
      {selected ? <View style={styles.radioDot} /> : null}
    </View>
  </UIPressable>
);

const styles = StyleSheet.create((theme) => ({
  option: (selected: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(14),
    padding: theme.s(12),
    borderRadius: theme.vs(12),
    borderWidth: 1,
    borderColor: selected ? theme.colors.white20 : "transparent",
    backgroundColor: selected ? theme.colors.white5 : "transparent",
  }),
  title: {
    flex: 1,
  },
  radio: (selected: boolean) => ({
    width: theme.vs(22),
    height: theme.vs(22),
    borderRadius: theme.vs(11),
    borderWidth: 1.5,
    borderColor: selected ? theme.colors.lavender : theme.colors.white40,
    alignItems: "center",
    justifyContent: "center",
  }),
  radioDot: {
    width: theme.vs(10),
    height: theme.vs(10),
    borderRadius: theme.vs(5),
    backgroundColor: theme.colors.lavender,
  },
}));
