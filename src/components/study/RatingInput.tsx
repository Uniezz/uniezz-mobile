import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIPressable } from "@/ui";
import {
  RATING_EMPTY,
  RATING_FILLED,
  RATING_FILL_TRANSITION,
  RATING_HIT_SLOP,
  RATING_ICON_SIZE,
  RATING_SLOTS,
} from "@/utils";

type RatingInputProps = {
  /** 0 when nothing is picked yet; a fraction, such as 3.6, fills part of an icon */
  value: number;
  /** whole values from 1 to 5, as the API accepts; without it the row only shows the value */
  onChange?: (rating: number) => void;
  /** a tap on the picked value takes it back: onChange gets 0 */
  isClearable?: boolean;
  disabled?: boolean;
  /** without it, the regular size */
  size?: "compact";
  /** a filled glyph; the empty slots show it dimmed. Flames for difficulty, as on the web */
  icon?: ComponentProps<typeof Icon>["name"];
};

export function RatingInput({
  value,
  onChange,
  isClearable = false,
  disabled,
  size,
  icon = "star-filled",
}: RatingInputProps) {
  const { t } = useTranslation();
  const iconSize = RATING_ICON_SIZE[size ?? "default"];
  styles.useVariants({ size });

  return (
    <View
      style={styles.row}
      accessible={!onChange}
      accessibilityLabel={
        onChange ? undefined : t("study.rateValue", { rating: value })
      }
    >
      {RATING_SLOTS.map((rating) => {
        // the part of this icon the value covers, 0 to 1
        const fill = Math.min(Math.max(value - rating + 1, 0), 1);
        const handlePress = () =>
          onChange?.(isClearable && rating === value ? 0 : rating);

        return (
          <UIPressable
            key={rating}
            haptic="selection"
            disabled={disabled || !onChange}
            onPress={onChange ? handlePress : undefined}
            hitSlop={RATING_HIT_SLOP}
            accessibilityRole={onChange ? "button" : undefined}
            accessibilityLabel={t("study.rateValue", { rating })}
            accessibilityState={{ selected: rating <= value, disabled }}
            accessibilityElementsHidden={!onChange}
            importantForAccessibility={
              onChange ? "auto" : "no-hide-descendants"
            }
            style={styles.slot}
          >
            <View>
              <Icon
                name={icon}
                size={iconSize}
                uniProps={(theme) => ({ color: theme.colors.white20 })}
              />
              <View style={styles.fill(fill)}>
                <EaseView
                  style={styles.fillIcon}
                  animate={fill > 0 ? RATING_FILLED : RATING_EMPTY}
                  transition={RATING_FILL_TRANSITION}
                >
                  <Icon
                    name={icon}
                    size={iconSize}
                    uniProps={(theme) => ({ color: theme.colors.amber })}
                  />
                </EaseView>
              </View>
            </View>
          </UIPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: { flexDirection: "row", alignSelf: "flex-start" },
  // padding, not a gap, so a tap between two icons still picks one
  slot: {
    variants: {
      size: {
        default: { paddingHorizontal: theme.s(5) },
        compact: { paddingHorizontal: theme.s(2) },
      },
    },
  },
  // clips the filled icon to the part the value covers
  fill: (fill: number) => ({
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: `${fill * 100}%`,
    overflow: "hidden",
  }),
  // absolute, so the narrow clip does not squeeze the glyph
  fillIcon: { position: "absolute", top: 0, left: 0 },
}));
