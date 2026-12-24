import { Tabs } from "expo-router";
import { BirthDateGate } from "@/components/meet";
import { useConnectionPreferences } from "@/hooks";
import { getMeetPage } from "@/store";

// the Meet tab's two pages, the meetups map and the students' cards, switched by MeetSwitch in their headers.
// Each loads when first opened, so the map takes no memory from those who only look at people
export default function MeetLayout() {
  const { data: preferences } = useConnectionPreferences();
  if (preferences && !preferences.birthDate) return <BirthDateGate />;

  return (
    <Tabs
      initialRouteName={getMeetPage()}
      // Back leaves the tab, not the page
      backBehavior="none"
      screenOptions={{ headerShown: false }}
      tabBar={() => null}
    >
      <Tabs.Screen name="map" />
      <Tabs.Screen name="people" />
    </Tabs>
  );
}
