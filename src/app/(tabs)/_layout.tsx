import { NativeTabs } from "expo-router/unstable-native-tabs";
import { useFeatureFlag } from "posthog-react-native";
import { useTranslation } from "react-i18next";
import { withUnistyles } from "react-native-unistyles";
import {
  useChatStream,
  useChatUnread,
  useConnectionPreferences,
  useDiscoverCards,
} from "@/hooks";
import {
  GUEST_TAB_REASONS,
  INITIAL_CONNECTION_FILTERS,
  TAB_ICONS,
  toDiscoverFilters,
  tabsHostNativeProps,
  unreadBadge,
} from "@/utils";
import { useSession } from "@/contexts";
import { showGuestSheet } from "@/store";

// the selected tab is the palette's lavender, not the system blue; ink read as disabled on the glass
// the labels in the app's Geist instead of the system font
const ThemedNativeTabs = withUnistyles(NativeTabs, (theme) => ({
  tintColor: theme.colors.lavender,
  labelStyle: {
    fontFamily: theme.fonts.Geist,
    // the Android tab bar's size (UIText xxs)
    fontSize: theme.vs(11),
    fontWeight: "500" as const,
  },
}));

export default function TabLayout() {
  const { t } = useTranslation();
  const { isGuest } = useSession();
  const chatEnabled = useFeatureFlag("chat") !== false;
  // live chat updates while signed in, only where chat is switched on; a guest has no chat
  const hasChat = chatEnabled && !isGuest;
  useChatStream(hasChat);
  const { data: unread } = useChatUnread(hasChat);
  const { data: preferences } = useConnectionPreferences();
  // the deck loads with the tabs, so Znajomi opens on its cards instead of a skeleton; nothing is read
  // here, so a swipe does not re-render the tabs
  useDiscoverCards(
    toDiscoverFilters(INITIAL_CONNECTION_FILTERS),
    !isGuest && Boolean(preferences?.birthDate),
  );

  // a guest sees every tab, but only Nauka opens; the others say why and offer to sign in. An unverified
  // account opens every tab and is asked to verify only when it acts (useStudentGate)
  const showLockedTabSheet = (tab: keyof typeof GUEST_TAB_REASONS) =>
    showGuestSheet(GUEST_TAB_REASONS[tab]);
  const handleLockedTabPress =
    (tab: keyof typeof GUEST_TAB_REASONS) =>
    (event: { data: { isPrevented: boolean } }) => {
      if (event.data.isPrevented) showLockedTabSheet(tab);
    };
  const lockedTabProps = (
    tab: keyof typeof GUEST_TAB_REASONS,
    isLocked: boolean,
  ) =>
    isLocked
      ? { disabled: true, listeners: { tabPress: handleLockedTabPress(tab) } }
      : {};

  return (
    <ThemedNativeTabs
      backBehavior="history"
      unstable_nativeProps={tabsHostNativeProps}
      // iOS 26: scrolling a list marked with ScrollViewMarker down shrinks the bar to the open tab
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="meet" {...lockedTabProps("meet", isGuest)}>
        <NativeTabs.Trigger.Icon
          src={TAB_ICONS.meet}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>
          {t("tabs.connections")}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="feed" {...lockedTabProps("feed", isGuest)}>
        <NativeTabs.Trigger.Icon
          src={TAB_ICONS.feed}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>{t("tabs.feed")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="chat"
        hidden={!chatEnabled}
        {...lockedTabProps("chat", isGuest)}
      >
        <NativeTabs.Trigger.Icon
          src={TAB_ICONS.chat}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>{t("tabs.chat")}</NativeTabs.Trigger.Label>
        {/* expo-router shows any text even when hidden, and a red dot for no text unless hidden:
              at 0 the badge needs both no text and hidden */}
        <NativeTabs.Trigger.Badge hidden={!unread?.totalUnread}>
          {unread?.totalUnread ? unreadBadge(unread.totalUnread) : undefined}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="study">
        <NativeTabs.Trigger.Icon
          src={TAB_ICONS.study}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>{t("tabs.exams")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </ThemedNativeTabs>
  );
}
