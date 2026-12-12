import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Profile } from "@/@types";
import { useUpdateMyProfile } from "@/hooks";
import { UISheetActions, UISwitch, UIText } from "@/ui";
import { PRIVACY_SETTINGS } from "@/utils";

type PrivacyPageProps = {
  privacy: Profile["privacy"];
  onSaved: () => void;
};

// who sees what on the profile: a page of the settings sheet
export const PrivacyPage = ({ privacy, onSaved }: PrivacyPageProps) => {
  const { t } = useTranslation();
  const { mutateAsync: updateProfile, isPending } = useUpdateMyProfile();
  const {
    control,
    handleSubmit,
    formState: { isDirty },
  } = useForm<Profile["privacy"]>({ values: privacy });
  const handleSavePress = handleSubmit(async (values) => {
    try {
      await updateProfile({ privacy: values });
      toast.success(t("app.saved"));
      onSaved();
    } catch {
      toast.error(t("apiState.profileSaveError"));
    }
  });
  return (
    <View style={styles.page}>
      <View>
        {PRIVACY_SETTINGS.map(([key, label], index) => (
          <Controller
            key={key}
            control={control}
            name={key}
            render={({ field }) => (
              <View style={styles.row(index > 0)}>
                <UIText weight="medium" style={styles.label}>
                  {t(label)}
                </UIText>
                <UISwitch
                  accessibilityLabel={t(label)}
                  value={field.value}
                  onValueChange={field.onChange}
                />
              </View>
            )}
          />
        ))}
      </View>
      <UISheetActions
        actionLabel={t("apiState.save")}
        isActionDisabled={!isDirty || isPending}
        isActionLoading={isPending}
        onActionPress={handleSavePress}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.vs(14),
  },
  row: (divided: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    minHeight: theme.vs(52),
    borderTopWidth: divided ? 1 : 0,
    borderTopColor: theme.colors.white5,
  }),
  label: {
    flex: 1,
  },
}));
