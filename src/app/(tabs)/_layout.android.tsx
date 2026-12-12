import { Tabs } from "expo-router";
import { useFeatureFlag } from "posthog-react-native";
import { useTranslation } from "react-i18next";
import { BirthDateSheet } from "@/components/meet";
import { GlassTabBar } from "@/components/tabs";
import { useSession } from "@/contexts";
import {
  useBirthDateGate,
  useChatStream,
  useChatUnread,
  useMyProfile,
} from "@/hooks";
import { showGuestSheet, showVerifySheet } from "@/store";
import { GUEST_TAB_REASONS } from "@/utils";

// Android draws its own floating tab bar; iOS keeps the system one (see _layout.tsx)
export default function TabLayout() {
  const { t } = useTranslation();
  const chatEnabled = useFeatureFlag("chat") === true;
  const { isGuest } = useSession();
  const { data: profile } = useMyProfile();
  // a Google/Apple account before it verifies: chat and Connections ask it to verify
  const isUnverified = !isGuest && profile?.verified === false;
  // live chat updates while signed in, only where chat is switched on; a guest or unverified account has no chat
  const hasChat = chatEnabled && !isGuest && !isUnverified;
  useChatStream(hasChat);
  const { data: unread } = useChatUnread(hasChat);
  const { birthDateRef, requestBirthDate, handleDismiss } = useBirthDateGate();

  // a guest sees every tab, but only Nauka opens; the others say why and offer to sign in. An unverified
  // account opens all but chat and Connections, which offer to verify
  const handleLockedTabPress =
    (tab: keyof typeof GUEST_TAB_REASONS) =>
    (event: { preventDefault: () => void }) => {
      event.preventDefault();
      if (isGuest || tab === "feed") showGuestSheet(GUEST_TAB_REASONS[tab]);
      else showVerifySheet();
    };
  const lockedTabListeners = (
    tab: keyof typeof GUEST_TAB_REASONS,
    isLocked: boolean,
  ) => (isLocked ? { tabPress: handleLockedTabPress(tab) } : undefined);

  const handleMeetTabPress = (event: { preventDefault: () => void }) => {
    if (isGuest || isUnverified) return handleLockedTabPress("meet")(event);
    if (requestBirthDate()) event.preventDefault();
  };

  return (
    <>
      <Tabs
        backBehavior="history"
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <GlassTabBar {...props} />}
      >
        <Tabs.Screen
          name="feed"
          options={{ title: t("tabs.feed") }}
          listeners={lockedTabListeners("feed", isGuest)}
        />
        <Tabs.Protected guard={chatEnabled}>
          <Tabs.Screen
            name="chat"
            options={{
              title: t("tabs.chat"),
              tabBarBadge: unread?.totalUnread || undefined,
            }}
            listeners={lockedTabListeners("chat", isGuest || isUnverified)}
          />
        </Tabs.Protected>
        <Tabs.Screen
          name="meet"
          options={{ title: t("tabs.connections") }}
          listeners={{ tabPress: handleMeetTabPress }}
        />
        <Tabs.Screen name="study" options={{ title: t("tabs.exams") }} />
      </Tabs>
      <BirthDateSheet ref={birthDateRef} onDismiss={handleDismiss} />
    </>
  );
}
