import type { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIPressable, Icon, UIBadge, UIGlass, UIText } from "@/ui";
import { FEED_TAB_ICON } from "@/utils";

type IconName = ComponentProps<typeof Icon>["name"];

// expo-router passes its own vendored navigator types, so take the shape from `tabBar`
type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

// the shadow of the iOS 26 tab bar: one glyph per tab, whatever the platform set calls them; feed shows the logo
const TAB_ICONS: Record<string, IconName> = {
  chat: "message-circle",
  meet: "sparkles",
  study: "library-big",
};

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
        {route.name === "feed" ? (
          // the Uniezz "U", tinted like the glyphs beside it
          <Image source={FEED_TAB_ICON} style={styles.logo(isFocused)} />
        ) : (
          <Icon
            name={TAB_ICONS[route.name] ?? "newspaper"}
            size={22}
            uniProps={(theme) => ({
              color: isFocused ? theme.colors.white : theme.colors.white60,
            })}
          />
        )}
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
    <UIGlass radius={26} style={styles.bar}>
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
    </UIGlass>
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
  bar: {
    flexDirection: "row",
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
    backgroundColor: theme.colors.white10,
  },
  // the same 22pt box and colours as the Icon glyphs
  logo: (isFocused: boolean) => ({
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
