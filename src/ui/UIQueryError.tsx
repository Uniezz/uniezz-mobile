import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIButton } from "./UIButton";
import { UIText } from "./UIText";

export function UIQueryError({
  message,
  onRetry,
}: {
  message: string;
  /** a refetch; the button spins until its promise settles */
  onRetry: () => unknown;
}) {
  const { t } = useTranslation();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetryPress = async () => {
    setIsRetrying(true);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <View accessible accessibilityRole="alert" style={styles.container}>
      <UIText color="secondary">{message}</UIText>
      <UIButton
        type="secondary"
        loading={isRetrying}
        onPress={handleRetryPress}
        accessibilityLabel={t("apiState.retry")}
      >
        <UIText>{t("apiState.retry")}</UIText>
      </UIButton>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.vs(12),
    alignItems: "center",
    padding: theme.s(20),
  },
}));
