import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { RowPicker } from "@/components/RowPicker";
import { useCatalogueProgrammes } from "@/hooks";
import type { CatalogueProgramme, Programme } from "@/@types";
import {
  UIChip,
  UIFadeScrollView,
  UIInput,
  UIPressable,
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
  /** the programme being edited: its row shows at once, and its name starts the search */
  savedProgramme?: Programme;
  errorText?: string;
};

// the student's programme, picked from their university's catalogue: a search applied as they type and
// level chips and one inset list of the first 10 matches by name. A picked programme folds the search into
// its one row, so the rest of the form fits; tapping the row searches again
export const CatalogueProgrammePicker = ({
  universityId,
  value,
  onChange,
  savedProgramme,
  errorText,
}: CatalogueProgrammePickerProps) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState(savedProgramme?.programme ?? "");
  const [level, setLevel] = useState<CatalogueProgramme["level"]>();
  const [isSearching, setIsSearching] = useState(!value);
  // searched as the student types; React defers the value while it is busy, so fast typing skips requests
  const query = toSearchQuery(useDeferredValue(search));
  const { data, isPending, isError, refetch, hasNextPage } =
    useCatalogueProgrammes(universityId, query, level);
  const programmes = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const toItem = ({
    name,
    faculty,
    level,
  }: Pick<CatalogueProgramme, "name"> &
    Pick<Programme, "faculty" | "level">) => {
    const levelLabel = STUDY_LEVELS.find(([id]) => id === level)?.[1];
    return {
      topText: name,
      // the level first: it tells same-named programmes apart, and a long faculty name truncates after it
      bottomText: [levelLabel && t(levelLabel), faculty]
        .filter(Boolean)
        .join(" · "),
    };
  };
  const items = programmes.map(toItem);
  // the profile already has the edited programme's row, so it does not wait for the catalogue
  const picked =
    savedProgramme?.programmeId === value
      ? { ...savedProgramme, name: savedProgramme.programme }
      : programmes.find(({ id }) => id === value);

  const handleItemPress = (index: number) => {
    const next = programmes[index];
    if (!next) return;
    onChange(next.id);
    setIsSearching(false);
  };
  const handlePickedPress = () => setIsSearching(true);

  const handleAllLevelsPress = () => setLevel(undefined);

  if (!isSearching && picked) {
    return (
      <View style={styles.picker}>
        <View style={styles.caption}>
          <UIText size="xs" weight="semibold" color="secondary">
            {t("app.programme")}
          </UIText>
          <UIPressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={handlePickedPress}
          >
            <UIText size="sm" weight="semibold" color="link">
              {t("app.changeProgramme")}
            </UIText>
          </UIPressable>
        </View>
        {/* the row comes in with the form, not after it */}
        <LayoutAnimationConfig skipEntering>
          <RowPicker
            appearance="inset"
            items={[toItem(picked)]}
            selectedItem={0}
            onItemPress={handlePickedPress}
          />
        </LayoutAnimationConfig>
      </View>
    );
  }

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
  caption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
