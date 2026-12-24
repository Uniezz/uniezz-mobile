import { router, type Href } from "expo-router";
import { darkTheme } from "@/theme";

// expo-router mounts react-navigation's light default theme, which paints the area behind every
// native stack light grey, so the stack container and each screen are pinned to the app background
export const stackScreenOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: darkTheme.colors.ink },
} as const;

export const stackHostNativeProps = {
  nativeContainerStyle: { backgroundColor: darkTheme.colors.ink },
} as const;

// opens a tab from anywhere, such as a push: closes what is over the tabs (the stack's first screen), then switches.
// dismissTo alone leaves the tab that was open, or stacks a second copy of the tabs over a post
export const openTab = (href: Href) => {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
};

export const tabsHostNativeProps = {
  nativeContainerStyle: { backgroundColor: darkTheme.colors.ink },
} as const;

// each tab's icon, white on transparent: the tab bar tints it, so one image serves both states. Meet shows
// the Uniezz "U". The others ship only @3x: Metro picks the nearest scale and the system scales it down on
// @2x screens
export const TAB_ICONS = {
  feed: require("../../assets/images/tab-posts.png"),
  chat: require("../../assets/images/tab-chat.png"),
  meet: require("../../assets/images/tab-logo.png"),
  study: require("../../assets/images/tab-study.png"),
};
