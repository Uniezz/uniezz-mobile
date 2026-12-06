import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIPressable } from "./UIPressable";
import { UIText } from "./UIText";

type UISubTabsProps = {
  items: string[];
  selectedItemIndex: number;
  onPress: (selectedIndex: number) => void;
  /** a count in a purple pill beside a tab's label, by the tab's index, e.g. new message requests */
  badges?: (string | undefined)[];
};

export const UISubTabs = ({
  items,
  selectedItemIndex,
  onPress,
  badges,
}: UISubTabsProps) => (
  <View accessibilityRole="tablist" style={styles.container}>
    <View style={styles.tabs}>
      {items.map((item, index) => {
        const isSelected = index === selectedItemIndex;

        return (
          <UIPressable
            key={item}
            haptic={isSelected ? false : "selection"}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onPress(index)}
            style={styles.tab(isSelected)}
          >
            <UIText
              size="body"
              weight="semibold"
              color={isSelected ? "white" : "secondary"}
              numberOfLines={1}
            >
              {item}
            </UIText>
            {badges?.[index] ? (
              <View style={styles.badge}>
                <UIText size="xs" weight="semibold">
                  {badges[index]}
                </UIText>
              </View>
            ) : null}
          </UIPressable>
        );
      })}
    </View>
  </View>
);

const styles = StyleSheet.create((theme) => ({
  container: {
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(6),
  },
  tabs: { flexDirection: "row" },
  tab: (isSelected: boolean) => ({
    flex: 1,
    flexDirection: "row",
    gap: theme.s(6),
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: theme.vs(2),
    borderBottomColor: isSelected ? theme.colors.white : "transparent",
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(12),
  }),
  // as the chat row's unread count
  badge: {
    paddingVertical: theme.vs(1),
    paddingHorizontal: theme.s(7),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.purple,
  },
}));
