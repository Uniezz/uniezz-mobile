import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { CoinHistoryEntry } from "@/@types";
import { UIText } from "@/ui";

type GrantRowProps = {
  entry: CoinHistoryEntry;
};

// one line of the coin history: what paid coins, or what they were spent on
export const GrantRow = ({ entry }: GrantRowProps) => {
  const { i18n } = useTranslation();
  const { label, createdAt, amount } = entry;
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(createdAt));

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <UIText weight="medium">{label}</UIText>
        <UIText size="xs" color="secondary">
          {date}
        </UIText>
      </View>
      <UIText weight="semibold" color={amount > 0 ? "amber" : "secondary"}>
        {amount > 0 ? `+${amount}` : `−${-amount}`}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    paddingVertical: theme.vs(10),
  },
  text: { flex: 1, gap: theme.vs(2) },
}));
