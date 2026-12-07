import { router } from "expo-router";
import { useTranslation } from "react-i18next";

import { StyleSheet } from "react-native-unistyles";
import { View } from "react-native";
import { UIPressable, UICoin, UIRollingNumber } from "@/ui";
import { formatCompactCount } from "@/utils";

type CoinBalanceProps = {
  coins: number;
  /** off on the rewards screen itself, where it only shows the balance */
  isPressable?: boolean;
};

// the student's balance in the profile header, a pill that opens the rewards screen
export const CoinBalance = ({
  coins,
  isPressable = true,
}: CoinBalanceProps) => {
  const { t } = useTranslation();
  const handlePress = () => router.push("/rewards");

  return (
    <UIPressable
      accessibilityRole={isPressable ? "button" : "text"}
      accessibilityLabel={`${t("rewards.balance")}: ${coins}`}
      onPress={isPressable ? handlePress : undefined}
      disabled={!isPressable}
      hitSlop={6}
    >
      <View style={styles.button}>
        <UICoin size="sm" />
        <UIRollingNumber value={formatCompactCount(coins)} weight="semibold" />
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // a quiet grey pill, so the balance reads as something to tap beside the plain icon buttons
  button: {
    height: theme.vs(34),
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
    paddingLeft: theme.s(5),
    paddingRight: theme.s(12),
    borderRadius: theme.vs(17),
    backgroundColor: theme.colors.white8,
  },
}));
