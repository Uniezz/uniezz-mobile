import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MeetupFilter } from "@/@types";
import { UIChip, UIFadeScrollView } from "@/ui";
import { MEETUP_FILTERS } from "@/utils";

type MeetupFiltersProps = {
  filter: MeetupFilter;
  onChange: (filter: MeetupFilter) => void;
};

// the chips over the map: which meetups it shows, by when they start
export const MeetupFilters = ({ filter, onChange }: MeetupFiltersProps) => {
  const { t } = useTranslation();

  return (
    <UIFadeScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {MEETUP_FILTERS.map(([value, label]) => {
        const handlePress = () => onChange(value);
        return (
          <View key={value} style={styles.chip}>
            <UIChip
              label={t(label)}
              selected={filter === value}
              onPress={handlePress}
            />
          </View>
        );
      })}
    </UIFadeScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  content: {
    gap: theme.s(8),
    paddingHorizontal: theme.s(16),
  },
  // the chips are see-through; over streets they need a dark fill
  chip: {
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.ink90,
  },
}));
