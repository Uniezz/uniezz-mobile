import type { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIPressable, UIBadge, UIText } from "@/ui";
import { TAB_ICONS } from "@/utils";

// expo-router passes its own vendored navigator types, so take the shape from `tabBar`
type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

type GlassTabItemProps = {
  route: TabBarProps["state"]["routes"][number];
  isFocused: boolean;
  label: string | undefined;
  /** a count over the icon, e.g. unread chat messages */
  badge: number | string | undefined;
} & Pick<TabBarProps, "navigation">;

const GlassTabItem = ({
  route,
  isFocused,
  label,
  badge,
  navigation,
}: GlassTabItemProps) => {
  const handlePress = () => {
    const event = navigation.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  // the tab routes are fixed, so the name is always one of the icons
  const icon =
    TAB_ICONS[route.name as keyof typeof TAB_ICONS] ?? TAB_ICONS.feed;

  const handleLongPress = () => {
    navigation.emit({ type: "tabLongPress", target: route.key });
  };

  return (
    <UIPressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      onPress={handlePress}
      onLongPress={handleLongPress}
      style={[styles.item, isFocused && styles.selected]}
    >
      <View>
        {/* the same images as the iOS tab bar, tinted here */}
        <Image
          source={isFocused ? icon.selected : icon.default}
          style={styles.icon(isFocused)}
        />
        {typeof badge === "number" ? (
          <View style={styles.badge}>
            <UIBadge count={badge} />
          </View>
        ) : null}
      </View>
      <UIText
        size="xxs"
        weight={isFocused ? "semibold" : "medium"}
        color={isFocused ? "white" : "secondary"}
      >
        {label}
      </UIText>
    </UIPressable>
  );
};

// iOS 26 look on Android: a floating glass pill instead of the system tab bar
export const GlassTabBar = ({
  state,
  descriptors,
  navigation,
}: TabBarProps) => (
  <View pointerEvents="box-none" style={styles.slot}>
    <View style={styles.bar}>
      {state.routes.map((route, index) => (
        <GlassTabItem
          key={route.key}
          route={route}
          isFocused={state.index === index}
          label={descriptors[route.key]?.options.title}
          badge={descriptors[route.key]?.options.tabBarBadge}
          navigation={navigation}
        />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create((theme, rt) => ({
  // the bar floats over the screen, so the scene keeps the full height
  slot: {
    position: "absolute",
    left: theme.s(16),
    right: theme.s(16),
    bottom: rt.insets.bottom + theme.vs(8),
  },
  // glass without a blur, which Android redraws on every frame the feed scrolls under it: a see-through fill,
  // a light line along the top edge and a soft drop shadow
  bar: {
    flexDirection: "row",
    borderRadius: theme.vs(26),
    backgroundColor: theme.colors.surface82,
    boxShadow: `inset 0 1px 0 ${theme.colors.white28}, 0 ${theme.vs(8)}px ${theme.vs(24)}px ${theme.colors.black45}`,
    alignItems: "center",
    padding: theme.vs(6),
    gap: theme.s(4),
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.vs(2),
    paddingVertical: theme.vs(6),
    borderRadius: theme.vs(20),
  },
  selected: {
    backgroundColor: theme.colors.white12,
  },
  icon: (isFocused: boolean) => ({
    width: 22,
    height: 22,
    tintColor: isFocused ? theme.colors.white : theme.colors.white60,
  }),
  // over the icon's top right corner, as the system tab bar draws it
  badge: {
    position: "absolute",
    top: -theme.vs(6),
    left: theme.s(12),
  },
}));
