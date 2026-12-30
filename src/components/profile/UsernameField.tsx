import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIInput, UIText } from "@/ui";
import {
  USERNAME_FORMAT_ERROR,
  USERNAME_MAX_LENGTH,
  USERNAME_RULES,
} from "@/utils";

type UsernameFieldProps = {
  value: string;
  onChange: (username: string) => void;
  onBlur: () => void;
  /** the field's error message key, from the schema or the API */
  errorKey?: string;
  isInSheet?: boolean;
};

// the username field with its format rules below, each ticked off live as the student types: onboarding and
// the personal details page
export const UsernameField = ({
  value,
  onChange,
  onBlur,
  errorKey,
  isInSheet,
}: UsernameFieldProps) => {
  const { t } = useTranslation();
  // the API stores usernames in lowercase, so the field shows them that way
  const handleChangeText = (text: string) => onChange(text.toLowerCase());

  return (
    <View style={styles.group}>
      <UIInput
        isInSheet={isInSheet}
        captionText={t("onboarding.username.caption")}
        placeholder={t("onboarding.usernameHint")}
        value={value}
        onChangeText={handleChangeText}
        onBlur={onBlur}
        // a format error shows as the red rules below, not as a text
        errorText={
          errorKey && errorKey !== USERNAME_FORMAT_ERROR
            ? t(errorKey)
            : undefined
        }
        // iOS offers only keyboards with Latin letters
        keyboardType="ascii-capable"
        maxChars={USERNAME_MAX_LENGTH}
      />
      <View style={styles.rules}>
        {USERNAME_RULES.map((rule) => {
          const isMet = rule.test(value);
          // after a rejected submit, unmet rules turn red instead of gray
          const hasError = Boolean(errorKey);
          return (
            <View key={rule.key} style={styles.rule}>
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
              <UIText
                size="xs"
                color={isMet ? "success" : hasError ? "error" : "gray"}
              >
                {t(rule.key)}
              </UIText>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  group: {
    gap: theme.vs(8),
  },
  rules: {
    gap: theme.vs(6),
  },
  rule: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
}));
