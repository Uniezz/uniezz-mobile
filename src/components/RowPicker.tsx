import { ReactNode } from "react";
import type { StaffRole } from "@/@types";
import {
  UIPressable,
  UIGlass,
  UIStaffBadge,
  UIStudentName,
  UIText,
} from "@/ui";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";

export type RowItem = {
  leading?: ReactNode;
  topText: string;
  /** the student `topText` names: their staff badge, and the colour and badge they bought */
  staff?: StaffRole;
  bottomText?: string;
  /** sits before `bottomText`, e.g. a university logo */
  bottomLeading?: ReactNode;
};

type RowPickerProps = {
  items: RowItem[];
  selectedItem: number;
  onItemPress: (idx: number) => void;
} & UnistylesVariants<typeof styles>;

type RowPickerItemProps = {
  item: RowItem;
  isSelected: boolean;
  isLast: boolean;
  onPress: () => void;
  /** a checkbox for multi-select lists, a radio otherwise */
  isMultiple?: boolean;
} & UnistylesVariants<typeof styles>;

// one row of the picker; exported so long lists (FlashList) can render the same rows
export const RowPickerItem = ({
  item,
  isSelected,
  isLast,
  onPress,
  isMultiple = false,
  appearance,
}: RowPickerItemProps) => {
  styles.useVariants({ appearance });
  return (
    <UIPressable
      onPress={onPress}
      accessibilityRole={isMultiple ? "checkbox" : "radio"}
      accessibilityState={
        isMultiple ? { checked: isSelected } : { selected: isSelected }
      }
      style={styles.item(isSelected, isLast)}
    >
      {item.leading}
      <View style={styles.textContainer}>
        <View style={styles.line}>
          <UIStudentName
            name={item.topText}
            look={item.staff?.style}
            size="rg"
            weight="semibold"
            numberOfLines={1}
            style={styles.name}
          />
          {item.bottomText ? null : (
            <UIStaffBadge staff={item.staff} size="sm" />
          )}
        </View>
        {item.bottomText ? (
          <View style={styles.line}>
            {item.bottomLeading}
            <UIText size="sm" color="secondary" style={styles.bottomText}>
              {item.bottomText}
            </UIText>
            <UIStaffBadge staff={item.staff} size="sm" />
          </View>
        ) : null}
      </View>
      <View style={styles.radio(isSelected)}>
        {isSelected ? <View style={styles.radioDot} /> : null}
      </View>
    </UIPressable>
  );
};

export const RowPicker = ({
  items,
  selectedItem,
  onItemPress,
  appearance,
}: RowPickerProps) => {
  styles.useVariants({ appearance });
  return (
    <UIGlass style={styles.group}>
      {items.map((item, index) => {
        const handlePress = () => {
          onItemPress(index);
        };
        return (
          <Animated.View
            key={index}
            entering={FadeInDown.duration(380).delay(index * 70)}
          >
            <RowPickerItem
              item={item}
              isSelected={selectedItem === index}
              isLast={index === items.length - 1}
              onPress={handlePress}
              appearance={appearance}
            />
          </Animated.View>
        );
      })}
    </UIGlass>
  );
};

const styles = StyleSheet.create((theme) => {
  // shared by the inset and plain appearances, which differ only in their dividers
  const insetItem = (isItemSelected: boolean) => ({
    paddingVertical: theme.vs(11),
    paddingHorizontal: theme.s(10),
    backgroundColor: isItemSelected ? theme.colors.white5 : "transparent",
    // constant 1px border on every row so selecting one doesn't shift the content
    borderWidth: 1,
    borderBottomWidth: 1,
    borderColor: isItemSelected ? theme.colors.white20 : "transparent",
  });
  const insetRadio = (isItemSelected: boolean) => ({
    borderWidth: 1.5,
    borderColor: isItemSelected ? theme.colors.lavender : theme.colors.white20,
    backgroundColor: "transparent",
  });
  const insetRadioDot = {
    width: theme.vs(10),
    height: theme.vs(10),
    borderRadius: theme.vs(5),
    backgroundColor: theme.colors.lavender,
  };
  return {
    group: {
      backgroundColor: theme.colors.ink70,
      borderRadius: theme.vs(24),
      variants: {
        appearance: {
          inset: {
            padding: theme.s(6),
            gap: theme.vs(2),
            backgroundColor: theme.colors.white3,
            borderColor: theme.colors.white12,
          },
        },
      },
    },
    textContainer: {
      flex: 1,
      gap: theme.vs(2),
    },
    name: { flexShrink: 1 },
    line: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.s(6),
    },
    // fills the line, so the staff badge sits at its right end. Geist's caps sit below the middle of its line
    // box, so beside the logo the text looks low
    bottomText: {
      flex: 1,
      transform: [{ translateY: -theme.vs(1) }],
    },
    item: (isItemSelected: boolean, isLast: boolean) => ({
      alignItems: "center",
      flexDirection: "row",
      gap: theme.s(12),
      paddingVertical: theme.vs(13),
      paddingHorizontal: theme.s(16),
      backgroundColor: isItemSelected ? theme.colors.purple20 : "transparent",
      borderBottomWidth: isLast ? 0 : 1,
      borderBottomColor: theme.colors.white5,
      variants: {
        appearance: {
          inset: {
            ...insetItem(isItemSelected),
            // only the selected row is rounded, so the dividers on the others stay straight
            borderRadius: isItemSelected ? theme.vs(12) : 0,
            borderBottomColor: isItemSelected
              ? theme.colors.white20
              : isLast
                ? "transparent"
                : theme.colors.white5,
          },
          // inset without dividers, for lists of people that read as plain rows
          plain: {
            ...insetItem(isItemSelected),
            borderRadius: theme.vs(12),
            // selected rows are cards of their own; the gap keeps two in a row from reading as stacked
            marginBottom: isLast ? 0 : theme.vs(4),
            borderBottomColor: isItemSelected
              ? theme.colors.white20
              : "transparent",
          },
        },
      },
    }),
    radio: (isItemSelected: boolean) => ({
      width: theme.vs(22),
      height: theme.vs(22),
      borderRadius: theme.vs(11),
      borderWidth: isItemSelected ? 0 : 1.5,
      borderColor: theme.colors.white20,
      backgroundColor: isItemSelected ? theme.colors.white : "transparent",
      justifyContent: "center",
      alignItems: "center",
      variants: {
        appearance: {
          inset: insetRadio(isItemSelected),
          plain: insetRadio(isItemSelected),
        },
      },
    }),
    radioDot: {
      width: theme.vs(8),
      height: theme.vs(8),
      borderRadius: theme.vs(4),
      backgroundColor: theme.colors.ink,
      variants: {
        appearance: {
          inset: insetRadioDot,
          plain: insetRadioDot,
        },
      },
    },
  };
});
