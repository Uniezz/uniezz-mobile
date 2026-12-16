import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIText } from "@/ui";
import { USERNAME_RULES } from "@/utils";

type UsernameRulesProps = {
  username: string;
  /** after a rejected submit, unmet rules turn red instead of gray */
  hasError: boolean;
};

// the username's format rules under its field, each ticked off live as the student types
export const UsernameRules = ({ username, hasError }: UsernameRulesProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.list}>
      {USERNAME_RULES.map((rule) => {
        const isMet = rule.test(username);
        const color = isMet ? "success" : hasError ? "error" : "gray";
        return (
          <View key={rule.key} style={styles.row}>
            <Icon
              name={isMet ? "check" : "x"}
              size={14}
              uniProps={(theme) => ({
                color: isMet
                  ? theme.colors.green
                  : hasError
                    ? theme.colors.red
                    : theme.colors.white40,
              })}
            />
            <UIText size="xs" color={color}>
              {t(rule.key)}
            </UIText>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  list: {
    gap: theme.vs(6),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
}));
