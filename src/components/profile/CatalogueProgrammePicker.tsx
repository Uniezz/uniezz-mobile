import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { RowPicker } from "@/components/RowPicker";
import { useCatalogueProgrammes } from "@/hooks";
import type { CatalogueProgramme } from "@/@types";
import {
  UIChip,
  UIFadeScrollView,
  UIInput,
  UIQueryError,
  UISpinner,
  UIText,
} from "@/ui";
import { CATALOGUE_LEVELS, STUDY_LEVELS, toSearchQuery } from "@/utils";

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
// level chips and one inset list of the first 10 matches by name
export const CatalogueProgrammePicker = ({
  universityId,
  value,
  onChange,
  initialSearch = "",
  errorText,
}: CatalogueProgrammePickerProps) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState(initialSearch);
  const [level, setLevel] = useState<CatalogueProgramme["level"]>();
  // searched as the student types; React defers the value while it is busy, so fast typing skips requests
  const query = toSearchQuery(useDeferredValue(search));
  const { data, isPending, isError, refetch, hasNextPage } =
    useCatalogueProgrammes(universityId, query, level);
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

  const handleAllLevelsPress = () => setLevel(undefined);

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
      <UIFadeScrollView
        horizontal
        fadeColor="surface"
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.chips}
      >
        <UIChip
          label={t("app.all")}
          selected={level === undefined}
          onPress={handleAllLevelsPress}
        />
        {CATALOGUE_LEVELS.map(([value, label]) => (
          <UIChip
            key={value}
            label={t(label)}
            selected={level === value}
            onPress={() => setLevel(value)}
          />
        ))}
      </UIFadeScrollView>
      {errorText ? (
        <UIText size="sm" color="error">
          {errorText}
        </UIText>
      ) : null}
      {isPending ? (
        <UISpinner />
      ) : isError ? (
        <UIQueryError message={t("apiState.error")} onRetry={refetch} />
      ) : items.length === 0 ? (
        <UIText size="sm" color="secondary">
          {t("app.noProgrammes")}
        </UIText>
      ) : (
        <>
          <RowPicker
            appearance="inset"
            items={items}
            selectedItem={programmes.findIndex(({ id }) => id === value)}
            onItemPress={handleItemPress}
          />
          {/* no paging: the list keeps its size, and a narrower search or a level finds the rest */}
          {hasNextPage ? (
            <UIText size="sm" color="secondary">
              {t("app.refineProgrammes")}
            </UIText>
          ) : null}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  picker: {
    gap: theme.vs(8),
  },
  // the chip row runs edge to edge so chips scroll under the fades instead of being cut at the inset
  bleed: {
    marginHorizontal: -theme.s(16),
  },
  chips: {
    gap: theme.s(6),
    paddingHorizontal: theme.s(16),
  },
}));
