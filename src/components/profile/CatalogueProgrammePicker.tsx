import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { RowPicker } from "@/components/RowPicker";
import { useCatalogueProgrammes } from "@/hooks";
import { UIInput, UIQueryError, UIText } from "@/ui";
import { STUDY_LEVELS, toSearchQuery } from "@/utils";

type CatalogueProgrammePickerProps = {
  universityId: string;
  /** the picked programme's id, or "" before one is picked */
  value: string;
  onChange: (programmeId: string) => void;
  /** starts the search, e.g. with the name of the programme being edited, so it shows in the list */
  initialSearch?: string;
  errorText?: string;
};

// the student's programme, picked from their university's catalogue: a search applied as they type and
// one inset list of the first 3 matches by name
export const CatalogueProgrammePicker = ({
  universityId,
  value,
  onChange,
  initialSearch = "",
  errorText,
}: CatalogueProgrammePickerProps) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState(initialSearch);
  // searched as the student types; React defers the value while it is busy, so fast typing skips requests
  const query = toSearchQuery(useDeferredValue(search));
  const { data, isPending, isError, refetch } = useCatalogueProgrammes(
    universityId,
    query,
  );
  const programmes = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const items = programmes.map(({ name, faculty, level }) => {
    const levelLabel = STUDY_LEVELS.find(([id]) => id === level)?.[1];
    return {
      topText: name,
      // the level first: it tells same-named programmes apart, and a long faculty name truncates after it
      bottomText: [levelLabel && t(levelLabel), faculty]
        .filter(Boolean)
        .join(" · "),
    };
  });

  const handleItemPress = (index: number) => {
    const picked = programmes[index];
    if (picked) onChange(picked.id);
  };

  return (
    <View style={styles.picker}>
      <UIInput
        isInSheet
        captionText={t("app.programme")}
        placeholder={t("app.searchProgrammes")}
        value={search}
        onChangeText={setSearch}
        returnKeyType="done"
        maxLength={120}
      />
      {errorText ? (
        <UIText size="sm" color="error">
          {errorText}
        </UIText>
      ) : null}
      {isPending ? (
        <ActivityIndicator color="white" />
      ) : isError ? (
        <UIQueryError message={t("apiState.error")} onRetry={refetch} />
      ) : items.length === 0 ? (
        <UIText size="sm" color="secondary">
          {t("app.noProgrammes")}
        </UIText>
      ) : (
        <RowPicker
          appearance="inset"
          items={items}
          selectedItem={programmes.findIndex(({ id }) => id === value)}
          onItemPress={handleItemPress}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  picker: {
    gap: theme.vs(8),
  },
}));
