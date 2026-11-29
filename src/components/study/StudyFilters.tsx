import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useUniversities } from "@/hooks";
import { UIFilters, UIUniversityFilterRow } from "@/ui";

type StudyFiltersProps = {
  universityId?: string;
  onUniversityChange: (universityId: string | undefined) => void;
};

export function StudyFilters({
  universityId,
  onUniversityChange,
}: StudyFiltersProps) {
  const { t } = useTranslation();
  const { data: universities = [] } = useUniversities();
  const sheetRef = useRef<BottomSheetModal>(null);
  const handleAllUniversitiesPress = () => onUniversityChange(undefined);

  return (
    <UIFilters ref={sheetRef} title={t("study.filters")}>
      <UIUniversityFilterRow
        universities={universities}
        selectedIds={universityId ? [universityId] : []}
        allLabel={t("app.allUniversities")}
        isAllSelected={universityId === undefined}
        onAllPress={handleAllUniversitiesPress}
        onUniversityPress={onUniversityChange}
      />
    </UIFilters>
  );
}
