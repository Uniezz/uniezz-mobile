import { zodResolver } from "@hookform/resolvers/zod";
import { usePostHog } from "posthog-react-native";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type {
  Programme,
  ProgrammeFormValues,
  ProgrammeSelection,
} from "@/@types";
import {
  useAddMyProgramme,
  useDeleteMyProgramme,
  useReplaceMyProgramme,
} from "@/hooks";
import { programmeSchema } from "@/schemas";
import { CatalogueProgrammePicker } from "./CatalogueProgrammePicker";
import {
  UIPressable,
  UIChip,
  UIFadeScrollView,
  UISheetActions,
  UISegmented,
  UISpinner,
  UIText,
  UIAlert,
} from "@/ui";
import {
  STUDY_YEARS,
  STUDY_MODES,
  STUDY_STATUSES,
  toProgrammeBody,
  toProgrammeValues,
  captureAction,
  apiErrorKey,
} from "@/utils";

type ProgrammeFormProps = {
  programmes: Programme[];
  /** the programme to edit, or "new" for an empty form */
  selection: Exclude<ProgrammeSelection, null>;
  /** saved or removed: back to the list */
  onDone: () => void;
  /** unsaved edits, so the sheet asks before going back or closing */
  onDirtyChange: (isDirty: boolean) => void;
  universityId: string;
};

// one programme's form: the catalogue programme, year, mode and status, with Save and, for a saved one, Remove
export const ProgrammeForm = ({
  programmes,
  selection,
  onDone,
  onDirtyChange,
  universityId,
}: ProgrammeFormProps) => {
  const { t } = useTranslation();
  const posthog = usePostHog();
  const programme = programmes.find(({ id }) => id === selection);
  const { mutateAsync: replace, isPending: isReplacing } =
    useReplaceMyProgramme();
  const { mutateAsync: add, isPending: isAdding } = useAddMyProgramme();
  const { mutateAsync: remove, isPending: isRemoving } = useDeleteMyProgramme();
  const {
    control,
    handleSubmit,
    formState: { isDirty, isValid },
  } = useForm<ProgrammeFormValues>({
    resolver: zodResolver(programmeSchema),
    // follows the picked programme, so switching or reopening starts from it
    values: toProgrammeValues(programme),
    mode: "onChange",
  });

  const handleSavePress = handleSubmit(
    async (values) => {
      try {
        await (programme
          ? replace({
              id: programme.id,
              body: toProgrammeBody(values, programme.isPrimary),
            })
          : // the first programme becomes primary
            add(toProgrammeBody(values, programmes.length === 0)));
        toast.success(t("app.saved"));
        onDone();
      } catch (error) {
        toast.error(t(apiErrorKey(error, "apiState.profileSaveError")));
      }
    },
    () =>
      captureAction(
        posthog,
        programme ? "programme_update_form" : "programme_add_form",
        "validation_failed",
      ),
  );
  const isUnsaved = isDirty && !isReplacing && !isAdding;
  // the sheet's back chevron and backdrop live outside this page
  useEffect(() => onDirtyChange(isUnsaved), [isUnsaved, onDirtyChange]);

  const handleMakePrimaryPress = async () => {
    if (!programme || isReplacing) return;
    try {
      await replace({
        id: programme.id,
        body: toProgrammeBody(toProgrammeValues(programme), true),
      });
      toast.success(t("app.saved"));
    } catch {
      toast.error(t("apiState.profileSaveError"));
    }
  };
  const confirmRemove = async () => {
    if (!programme) return;
    try {
      await remove(programme.id);
      toast.success(t("app.saved"));
      onDone();
    } catch {
      toast.error(t("apiState.profileSaveError"));
    }
  };
  const handleRemovePress = () =>
    UIAlert.show(t("app.remove"), programme?.programme, [
      { text: t("postComposer.cancel"), style: "cancel" },
      { text: t("app.remove"), style: "destructive", onPress: confirmRemove },
    ]);

  return (
    <View style={styles.page}>
      {programme && !programme.programmeId ? (
        <UIText size="sm" color="secondary">
          {t("app.programmeFromCatalogue")}
        </UIText>
      ) : null}
      <Controller
        control={control}
        name="programmeId"
        render={({ field, fieldState }) => (
          <CatalogueProgrammePicker
            universityId={universityId}
            value={field.value}
            onChange={field.onChange}
            initialSearch={programme?.programme}
            errorText={fieldState.error?.message && t(fieldState.error.message)}
          />
        )}
      />
      <Controller
        control={control}
        name="yearOfStudy"
        render={({ field }) => (
          <View style={styles.group}>
            <UIText size="xs" weight="semibold" color="secondary">
              {t("app.yearOfStudy")}
            </UIText>
            <UISegmented
              items={STUDY_YEARS}
              selectedItemIndex={(field.value ?? 0) - 1}
              onPress={(index) => field.onChange(index + 1)}
            />
          </View>
        )}
      />
      {(
        [
          ["modeOfStudies", "app.modeOfStudies", STUDY_MODES],
          ["status", "app.studyStatus", STUDY_STATUSES],
        ] as const
      ).map(([name, label, options]) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field }) => (
            <View style={styles.group}>
              <UIText size="xs" weight="semibold" color="secondary">
                {t(label)}
              </UIText>
              <UIFadeScrollView
                horizontal
                fadeColor="surface"
                showsHorizontalScrollIndicator={false}
                style={styles.bleed}
                contentContainerStyle={styles.chips}
              >
                {options.map(([value, optionLabel]) => (
                  <UIChip
                    key={value}
                    label={t(optionLabel)}
                    selected={field.value === value}
                    onPress={() => field.onChange(value)}
                  />
                ))}
              </UIFadeScrollView>
            </View>
          )}
        />
      ))}
      {/* PUT needs a catalogue programme, which an older one picks first */}
      {programme && !programme.isPrimary && programme.programmeId ? (
        <UIPressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ busy: isReplacing }}
          disabled={isReplacing}
          onPress={handleMakePrimaryPress}
          style={styles.makePrimary}
        >
          {isReplacing ? (
            <UISpinner />
          ) : (
            <UIText size="sm" weight="semibold" color="link">
              {t("app.makePrimary")}
            </UIText>
          )}
        </UIPressable>
      ) : null}
      <UISheetActions
        actionLabel={programme ? t("apiState.save") : t("app.addProgramme")}
        isActionDisabled={
          !isDirty || !isValid || isReplacing || isAdding || isRemoving
        }
        isActionLoading={isReplacing || isAdding}
        onActionPress={handleSavePress}
        destructiveLabel={programme ? t("app.remove") : undefined}
        onDestructivePress={handleRemovePress}
        isDestructiveLoading={isRemoving}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.vs(14),
  },
  makePrimary: {
    alignSelf: "flex-start",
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
  group: {
    gap: theme.vs(6),
  },
  // chip rows run edge to edge so chips scroll under the fades instead of being cut at the inset
  bleed: {
    marginHorizontal: -theme.s(8),
  },
  chips: {
    gap: theme.s(6),
    paddingHorizontal: theme.s(8),
  },
}));
