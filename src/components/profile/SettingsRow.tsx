import type { ComponentProps } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIPressable, UISpinner, UISwitch, UIText } from "@/ui";

type SettingsRowProps = {
  icon: ComponentProps<typeof Icon>["name"];
  label: string;
  isDestructive?: boolean;
  isDisabled?: boolean;
  /** a spinner in place of the chevron, and no press, while the row's action runs */
  isLoading?: boolean;
  /** the value beside the chevron, e.g. the language */
  detail?: string;
  /** a switch instead of the chevron */
  switchValue?: boolean;
  onPress: () => void;
};

// a row of the settings sheet: an icon, the label, then a chevron, a switch or nothing for a red action
export const SettingsRow = ({
  icon,
  label,
  isDestructive,
  isDisabled,
  isLoading,
  detail,
  switchValue,
  onPress,
}: SettingsRowProps) => {
  const hasSwitch = switchValue !== undefined;
  const content = (
    <>
      <Icon
        name={icon}
        size={20}
        uniProps={(theme) => ({
          color: isDestructive ? theme.colors.red : theme.colors.white60,
        })}
      />
      <UIText
        weight="medium"
        color={isDestructive ? "error" : "white"}
        style={styles.label}
      >
        {label}
      </UIText>
      {detail ? <UIText color="secondary">{detail}</UIText> : null}
      {hasSwitch ? (
        <UISwitch
          accessibilityLabel={label}
          value={switchValue}
          onValueChange={onPress}
        />
      ) : isLoading ? (
        <UISpinner />
      ) : isDestructive ? null : (
        <Icon name="chevron-right" size={18} />
      )}
    </>
  );
  if (hasSwitch) return <View style={styles.row}>{content}</View>;
  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      disabled={isDisabled || isLoading}
      onPress={onPress}
      style={styles.row}
    >
      {content}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    minHeight: theme.vs(52),
  },
  label: {
    flex: 1,
  },
}));
