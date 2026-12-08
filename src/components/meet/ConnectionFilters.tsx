import { Controller, type Control, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ConnectionFilterValues } from "@/@types";
import { GenderIcon } from "@/components/profile";
import { useUniversities } from "@/hooks";
import {
  Icon,
  UIChip,
  UIFilterRow,
  UISwitch,
  UIText,
  UIUniversityFilterRow,
} from "@/ui";
import {
  CONNECTION_GENDERS,
  CONNECTION_MODES,
  STUDY_LEVEL_OPTIONS,
  toggleValues,
} from "@/utils";

type ConnectionFiltersProps = {
  control: Control<ConnectionFilterValues>;
};

export const ConnectionFilters = ({ control }: ConnectionFiltersProps) => {
  const { t } = useTranslation();
  const { data: universities = [] } = useUniversities();
  // the faculty chips follow the picked universities
  const selectedUniversities = useWatch({ control, name: "universities" });
  // faculty and level only narrow the study buddy search
  const mode = useWatch({ control, name: "mode" });
  const faculties = universities
    .filter(
      ({ id }) =>
        selectedUniversities.length === 0 || selectedUniversities.includes(id),
    )
    .flatMap(({ id, faculties }) =>
      (faculties ?? []).map(({ name }) => ({ key: `${id}:${name}`, name })),
    );

  return (
    <View style={styles.container}>
      <Controller
        control={control}
        name="mode"
        render={({ field }) => (
          <UIFilterRow label={t("connections.lookingFor")}>
            {CONNECTION_MODES.map(([value, label, icon, color]) => (
              <UIChip
                key={value}
                label={t(label)}
                leading={
                  <Icon
                    name={icon}
                    size={16}
                    uniProps={(theme) => ({ color: theme.colors[color] })}
                  />
                }
                selected={field.value === value}
                onPress={() => field.onChange(value)}
              />
            ))}
          </UIFilterRow>
        )}
      />
      <Controller
        control={control}
        name="gender"
        render={({ field }) => (
          <UIFilterRow label={t("connections.showMe")}>
            {CONNECTION_GENDERS.map(([gender, label]) => (
              <UIChip
                key={label}
                label={t(label)}
                leading={gender ? <GenderIcon gender={gender} /> : undefined}
                selected={field.value === gender}
                onPress={() => field.onChange(gender)}
              />
            ))}
          </UIFilterRow>
        )}
      />
      <Controller
        control={control}
        name="universities"
        render={({ field }) => {
          const handleUniversityPress = (id: string) =>
            field.onChange(toggleValues(field.value, [id]));
          const handleAllPress = () => field.onChange([]);
          return (
            <UIUniversityFilterRow
              universities={universities}
              selectedIds={field.value}
              allLabel={t("app.all")}
              isAllSelected={field.value.length === 0}
              onAllPress={handleAllPress}
              onUniversityPress={handleUniversityPress}
            />
          );
        }}
      />
      {mode === "studyBuddy" ? (
        <>
          <Controller
            control={control}
            name="faculty"
            render={({ field }) => (
              <UIFilterRow label={t("app.faculty")}>
                <UIChip
                  label={t("connections.anyFaculty")}
                  selected={field.value === null}
                  onPress={() => field.onChange(null)}
                />
                {faculties.map(({ key, name }) => (
                  <UIChip
                    key={key}
                    label={name}
                    selected={field.value === name}
                    onPress={() => field.onChange(name)}
                  />
                ))}
              </UIFilterRow>
            )}
          />
          <Controller
            control={control}
            name="levels"
            render={({ field }) => (
              <UIFilterRow label={t("app.studyLevel")}>
                {STUDY_LEVEL_OPTIONS.map(([levels, label]) => (
                  <UIChip
                    key={label}
                    label={t(label)}
                    selected={levels.every((level) =>
                      field.value.includes(level),
                    )}
                    onPress={() =>
                      field.onChange(toggleValues(field.value, levels))
                    }
                  />
                ))}
              </UIFilterRow>
            )}
          />
        </>
      ) : null}
      <Controller
        control={control}
        name="matchInterests"
        render={({ field }) => (
          <View style={styles.switchRow}>
            <UIText weight="semibold">{t("connections.matchInterests")}</UIText>
            <UISwitch value={field.value} onValueChange={field.onChange} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.vs(12),
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
}));
