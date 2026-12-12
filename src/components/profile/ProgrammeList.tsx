import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Programme, ProgrammeSelection } from "@/@types";
import {
  Icon,
  UIPressable,
  UISheetActions,
  UIText,
  UIUniversityLogo,
} from "@/ui";

type ProgrammeListProps = {
  programmes: Programme[];
  /** programmes have no university of their own; the profile's is shown with each */
  universityId: string;
  /** a programme's id to edit it, "new" to add one */
  onSelect: (selection: Exclude<ProgrammeSelection, null>) => void;
};

// the student's programmes, each opening its form, and Add below them
export const ProgrammeList = ({
  programmes,
  universityId,
  onSelect,
}: ProgrammeListProps) => {
  const { t } = useTranslation();
  const rows = programmes.map((item) => {
    const handleRowPress = () => onSelect(item.id);
    return (
      <UIPressable
        key={item.id}
        accessibilityRole="button"
        onPress={handleRowPress}
        style={styles.row}
      >
        <UIUniversityLogo id={universityId} size="sm" />
        <View style={styles.rowText}>
          {item.isPrimary ? (
            <UIText size="xs" weight="medium" color="secondary">
              {t("app.primary")}
            </UIText>
          ) : null}
          <UIText weight="semibold" numberOfLines={1}>
            {item.programme}
          </UIText>
          {item.faculty ? (
            <UIText size="sm" color="secondary" numberOfLines={1}>
              {item.faculty}
            </UIText>
          ) : null}
        </View>
        <Icon name="chevron-right" size={18} />
      </UIPressable>
    );
  });

  const handleAddPress = () => onSelect("new");

  return (
    <View style={styles.page}>
      {rows}
      <UISheetActions
        actionLabel={t("app.addProgramme")}
        onActionPress={handleAddPress}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.vs(14),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    padding: theme.s(16),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: theme.colors.white10,
    backgroundColor: theme.colors.white3,
  },
  rowText: {
    flex: 1,
    gap: theme.vs(3),
  },
}));
