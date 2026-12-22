import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useCoinRate } from "@/hooks";
import { UICoin, UIHueSlider, UISwitch, UIText } from "@/ui";
import { DEFAULT_HUE, formatCompactCount, postFrameColor } from "@/utils";

type PostFrameFieldProps = {
  /** the frame's colour, or null for a post without one */
  value: number | null;
  onChange: (hue: number | null) => void;
};

// a coloured frame that makes the post stand out in the feed; bought when the post goes out
export const PostFrameField = ({ value, onChange }: PostFrameFieldProps) => {
  const { t } = useTranslation();
  const { data: price } = useCoinRate("post_frame");
  const handleSwitchChange = (isOn: boolean) =>
    onChange(isOn ? DEFAULT_HUE : null);

  // without a price there is nothing to buy it for
  if (price === undefined) return null;
  return (
    <View style={styles.field(value)}>
      <View style={styles.row}>
        <View style={styles.text}>
          <UIText size="sm" weight="semibold" color="soft">
            {t("rewards.postFrame")}
          </UIText>
          <UIText size="xs" color="secondary">
            {t("rewards.postFrameHint")}
          </UIText>
        </View>
        <UICoin size="xs" />
        <UIText size="sm" weight="semibold">
          {formatCompactCount(price)}
        </UIText>
        <UISwitch
          accessibilityLabel={`${t("rewards.postFrame")}, ${price}`}
          value={value !== null}
          onValueChange={handleSwitchChange}
        />
      </View>
      {value === null ? null : (
        <UIHueSlider
          hue={value}
          onChange={onChange}
          accessibilityLabel={t("rewards.postFrame")}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the border previews the frame; it is always there, so turning it on moves nothing
  field: (hue: number | null) => ({
    gap: theme.vs(8),
    padding: theme.s(14),
    borderRadius: theme.vs(16),
    borderWidth: 2,
    borderColor: hue === null ? theme.colors.white10 : postFrameColor(hue),
  }),
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  text: { flex: 1, gap: theme.vs(2) },
}));
