import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { GreetStep } from "@/components/onboarding";
import { Icon, UIIconButton, UIPage, UIText } from "@/ui";

// students to write a first message to, as onboarding's last step; a launch opens it before the feed (src/app/onboarding.tsx)
export default function GreetScreen() {
  const { t } = useTranslation();
  const handleClosePress = () => router.replace("/feed");

  return (
    <UIPage>
      <View style={styles.header}>
        <UIText size="xl" weight="bold" style={styles.title}>
          {t("onboarding.greet.title")}
        </UIText>
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("app.close")}
          onPress={handleClosePress}
        >
          <Icon name="x" size={20} />
        </UIIconButton>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <GreetStep hasProfileLinks />
      </ScrollView>
    </UIPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.s(12),
    paddingHorizontal: theme.s(20),
    paddingVertical: theme.vs(8),
  },
  title: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.s(20),
    paddingTop: theme.vs(12),
    paddingBottom: theme.vs(12),
  },
}));
