import type { ComponentProps } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "./icons";
import { UIButton } from "./UIButton";
import { UICoin } from "./UICoin";
import { UIText } from "./UIText";

export type UISheetActionsProps = {
  actionLabel: string;
  /** drawn left of the action's label, e.g. a paper plane on Send */
  actionIcon?: ComponentProps<typeof Icon>["name"];
  /** what the action costs in coins, after its label */
  actionPrice?: number;
  isActionDisabled?: boolean;
  /** a spinner on the action while it saves */
  isActionLoading?: boolean;
  onActionPress: () => void;
  /** optional red button left of the action, e.g. delete */
  destructiveLabel?: string;
  onDestructivePress?: () => void;
  /** a spinner on the red button while it deletes; it then takes no taps */
  isDestructiveLoading?: boolean;
};

// a sheet's buttons: the action, with an optional red one beside it. The form sheet's footer, or the end of
// a page in a sheet whose pages swap in place
export const UISheetActions = ({
  actionLabel,
  actionIcon,
  actionPrice,
  isActionDisabled,
  isActionLoading,
  onActionPress,
  destructiveLabel,
  onDestructivePress,
  isDestructiveLoading,
}: UISheetActionsProps) => (
  <View style={styles.row}>
    {destructiveLabel ? (
      <UIButton
        size="rg"
        type="danger"
        loading={isDestructiveLoading}
        onPress={onDestructivePress}
        style={styles.destructive}
      >
        <UIText size="md" weight="semibold">
          {destructiveLabel}
        </UIText>
      </UIButton>
    ) : null}
    <UIButton
      size="rg"
      disabled={isActionDisabled}
      loading={isActionLoading}
      onPress={onActionPress}
      style={styles.action}
    >
      {actionIcon ? (
        <Icon
          name={actionIcon}
          size={20}
          uniProps={(theme) => ({ color: theme.colors.ink })}
        />
      ) : null}
      <UIText size="md" color="black" weight="semibold">
        {actionLabel}
      </UIText>
      {actionPrice === undefined ? null : (
        <View style={styles.price}>
          <UICoin size="sm" />
          <UIText size="md" color="black" weight="semibold">
            {actionPrice}
          </UIText>
        </View>
      )}
    </UIButton>
  </View>
);

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    gap: theme.s(10),
  },
  price: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
  destructive: {
    width: "auto",
    paddingHorizontal: theme.s(24),
  },
  action: {
    flex: 1,
    width: "auto",
    flexDirection: "row",
    gap: theme.s(12),
  },
}));
