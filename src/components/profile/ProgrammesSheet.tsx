import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { type Ref, useState } from "react";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";
import type { Programme, ProgrammeSelection } from "@/@types";
import { UIFormSheet } from "@/ui";
import { ProgrammeForm } from "./ProgrammeForm";
import { ProgrammeList } from "./ProgrammeList";

type ProgrammesSheetProps = {
  ref: Ref<BottomSheetModal>;
  programmes: Programme[];
  /** programmes have no university of their own; the profile's is shown with each */
  universityId: string;
};

// the student's programmes in a sheet of their own (onboarding): the list, then a programme's form in place
export const ProgrammesSheet = ({
  ref,
  programmes,
  universityId,
}: ProgrammesSheetProps) => {
  const { t } = useTranslation();
  const [selection, setSelection] = useState<ProgrammeSelection>(null);
  const [isDirty, setIsDirty] = useState(false);
  const handleListPress = () => {
    setSelection(null);
    setIsDirty(false);
  };

  return (
    <UIFormSheet
      ref={ref}
      title={t("app.studyProgrammes")}
      onBackPress={selection === null ? undefined : handleListPress}
      backLabel={t("app.back")}
      // a closed sheet opens on the list next time
      onDismiss={handleListPress}
      isDirty={isDirty}
    >
      <Animated.View key={selection ?? "list"} entering={FadeIn}>
        {selection === null ? (
          <ProgrammeList
            programmes={programmes}
            universityId={universityId}
            onSelect={setSelection}
          />
        ) : (
          <ProgrammeForm
            programmes={programmes}
            selection={selection}
            universityId={universityId}
            onDone={handleListPress}
            onDirtyChange={setIsDirty}
          />
        )}
      </Animated.View>
    </UIFormSheet>
  );
};
