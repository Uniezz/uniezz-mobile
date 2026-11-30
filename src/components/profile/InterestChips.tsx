import { View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { UIGlass, UIText } from "@/ui";

type InterestChipsProps = {
  interests: string[];
} & UnistylesVariants<typeof styles>;

// "glass" blurs what is behind, for chips over a photo
export const InterestChips = ({
  interests,
  appearance,
}: InterestChipsProps) => {
  styles.useVariants({ appearance });
  const Chip = appearance === "glass" ? UIGlass : View;
  return (
    <View style={styles.row}>
      {interests.map((interest) => (
        <Chip key={interest} style={styles.chip}>
          <UIText
            size="sm"
            weight="medium"
            color={appearance === "glass" ? "white" : "soft"}
          >
            {interest}
          </UIText>
        </Chip>
      ))}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.s(8),
  },
  // a row stretches every chip to its tallest one (an emoji label is taller); the text stays centred
  chip: {
    justifyContent: "center",
    paddingVertical: theme.vs(5),
    paddingHorizontal: theme.s(11),
    borderRadius: theme.vs(999),
    borderWidth: 1,
    borderColor: theme.colors.white10,
    variants: {
      appearance: {
        default: { backgroundColor: theme.colors.white5 },
        glass: {},
      },
    },
  },
}));
