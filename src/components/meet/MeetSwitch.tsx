import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MeetPage } from "@/@types";
import { saveMeetPage } from "@/store";
import { UIPressable, UIText } from "@/ui";
import { MEET_PAGES } from "@/utils";

type MeetSwitchProps = {
  page: MeetPage;
};

// in place of the title on the Meet tab's pages: both names, the open one bright; a tap opens the other
export const MeetSwitch = ({ page }: MeetSwitchProps) => {
  const { t } = useTranslation();

  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {MEET_PAGES.map(([value, label, href]) => {
        const handlePress = () => {
          saveMeetPage(value);
          router.navigate(href);
        };
        return (
          <UIPressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: value === page }}
            hitSlop={{ top: 8, bottom: 8 }}
            onPress={handlePress}
            style={styles.page}
          >
            <UIText
              size="title1"
              weight="bold"
              color={value === page ? "white" : "gray"}
              numberOfLines={1}
              style={styles.label}
            >
              {t(label)}
            </UIText>
          </UIPressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  page: { flexShrink: 1 },
  // the other tabs' title line, so the header keeps its height
  label: { lineHeight: theme.vs(36) },
}));
