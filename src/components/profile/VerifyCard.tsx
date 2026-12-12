import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useMyVerification } from "@/hooks";
import { Icon, UIPressable, UIText } from "@/ui";

// on the profile of an unverified account (Google/Apple): what verifying unlocks, and the way to /verify;
// once a student ID photo is sent, that it is being checked
export const VerifyCard = () => {
  const { t } = useTranslation();
  const { data: verification } = useMyVerification();
  const isPending = verification?.status === "pending";
  const handlePress = () => router.push("/verify");

  return (
    <UIPressable
      accessibilityRole="button"
      onPress={handlePress}
      style={styles.card}
    >
      <Icon
        name={isPending ? "timer" : "shield-check"}
        size={24}
        uniProps={(theme) => ({ color: theme.colors.lavender })}
      />
      <View style={styles.text}>
        <UIText size="body" weight="semibold">
          {t(isPending ? "verify.reviewTitle" : "verify.cardTitle")}
        </UIText>
        <UIText size="xs" color="secondary">
          {t(isPending ? "verify.reviewText" : "verify.cardText")}
        </UIText>
      </View>
      <Icon
        name="chevron-right"
        size={20}
        uniProps={(theme) => ({ color: theme.colors.iconMuted })}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(16),
    paddingHorizontal: theme.s(12),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.lavender15,
    backgroundColor: theme.colors.lavender5,
  },
  text: {
    flex: 1,
    gap: theme.vs(3),
  },
}));
