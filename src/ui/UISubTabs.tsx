import { ScrollView, View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { UIPressable } from "./UIPressable";
import { UIText } from "./UIText";

type UISubTabsProps = UnistylesVariants<typeof styles> & {
  items: string[];
  selectedItemIndex: number;
  onPress: (selectedIndex: number) => void;
  /** a count in a purple pill beside a tab's label, by the tab's index, e.g. new message requests */
  badges?: (string | undefined)[];
};

// tabs under a screen's title; `layout="scroll"` lets many or long labels (Polish) scroll sideways
// instead of sharing the width
export const UISubTabs = ({
  items,
  selectedItemIndex,
  onPress,
  badges,
  layout,
}: UISubTabsProps) => {
  styles.useVariants({ layout });
  const tabs = items.map((item, index) => {
    const isSelected = index === selectedItemIndex;

    return (
      <UIPressable
        key={item}
        haptic={isSelected ? false : "selection"}
        accessibilityRole="tab"
        accessibilityState={{ selected: isSelected }}
        onPress={() => onPress(index)}
        style={[styles.tab(isSelected), styles.tabSize]}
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
  });

  return (
    <View accessibilityRole="tablist" style={styles.container}>
      {layout === "scroll" ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
        >
          {tabs}
        </ScrollView>
      ) : (
        <View style={styles.tabs}>{tabs}</View>
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    paddingBottom: theme.vs(6),
    variants: {
      layout: {
        default: { paddingHorizontal: theme.s(16) },
        // the row scrolls to the screen's edges; its content keeps the 16pt inset
        scroll: {},
      },
    },
  },
  tabs: {
    flexDirection: "row",
    variants: {
      layout: {
        default: {},
        // tabs that fit spread edge to edge, like the default row; only longer labels scroll
        scroll: {
          flexGrow: 1,
          justifyContent: "space-between",
          paddingHorizontal: theme.s(16),
          gap: theme.s(20),
        },
      },
    },
  },
  tab: (isSelected: boolean) => ({
    flexDirection: "row",
    gap: theme.s(6),
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: theme.vs(2),
    borderBottomColor: isSelected ? theme.colors.white : "transparent",
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(12),
  }),
  // filling the row, the tabs share its width; scrolling, each is as wide as its label
  tabSize: {
    variants: {
      layout: {
        default: { flex: 1 },
        scroll: {},
      },
    },
  },
  // as the chat row's unread count
  badge: {
    paddingVertical: theme.vs(1),
    paddingHorizontal: theme.s(7),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.purple,
  },
}));
