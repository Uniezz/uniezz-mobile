import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef } from "react";
import { type Control, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { StudyFilterValues } from "@/@types";
import { RowPicker } from "@/components/RowPicker";
import { useUniversities } from "@/hooks";
import { UIFilters, UIText, UIUniversityFilterRow } from "@/ui";

type StudyFiltersProps = {
  control: Control<StudyFilterValues>;
  /** e.g. resets the form to the applied filters */
  onOpen: () => void;
  /** applies the form, so the list refetches once, after the sheet closes */
  onClose: () => void;
  /** the faculty list, for courses: shown once a university with faculties is picked */
  hasFaculty: boolean;
};

export function StudyFilters({
  control,
  onOpen,
  onClose,
  hasFaculty,
}: StudyFiltersProps) {
  const { t } = useTranslation();
  const { data: universities = [] } = useUniversities();
  const sheetRef = useRef<BottomSheetModal>(null);
  const { field: university } = useController({
    control,
    name: "universityId",
  });
  const { field: faculty } = useController({ control, name: "facultyId" });
  const faculties =
    universities.find(({ id }) => id === university.value)?.faculties ?? [];
  const showsFaculties = hasFaculty && faculties.length > 0;

  // faculties belong to one university, so picking another clears it
  const handleUniversityChange = (id: string | undefined) => {
    university.onChange(id);
    faculty.onChange(undefined);
  };
  const handleAllUniversitiesPress = () => handleUniversityChange(undefined);
  // the first row is every faculty
  const handleFacultyPress = (index: number) =>
    faculty.onChange(faculties[index - 1]?.id);

  return (
    <UIFilters
      ref={sheetRef}
      title={t("study.filters")}
      onOpen={onOpen}
      onClose={onClose}
      pinned={
        <View style={styles.pinned}>
          <UIUniversityFilterRow
            universities={universities}
            selectedIds={university.value ? [university.value] : []}
            allLabel={t("app.allUniversities")}
            isAllSelected={university.value === undefined}
            onAllPress={handleAllUniversitiesPress}
            onUniversityPress={handleUniversityChange}
          />
          {showsFaculties ? (
            <UIText size="xs" weight="semibold" color="secondary">
              {t("study.faculty")}
            </UIText>
          ) : null}
        </View>
      }
    >
      {showsFaculties ? (
        <RowPicker
          items={[
            { topText: t("study.allFaculties") },
            ...faculties.map(({ name }) => ({ topText: name })),
          ]}
          selectedItem={
            faculties.findIndex(({ id }) => id === faculty.value) + 1
          }
          onItemPress={handleFacultyPress}
          appearance="inset"
        />
      ) : null}
    </UIFilters>
  );
}

const styles = StyleSheet.create((theme) => ({
  // the faculty heading sits right above the list
  pinned: {
    gap: theme.vs(12),
    paddingBottom: theme.vs(6),
  },
}));
