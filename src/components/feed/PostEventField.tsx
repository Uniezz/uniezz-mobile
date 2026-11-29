import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { Icon, UIPressable, UIGlass, UIText } from "@/ui";

type PickerMode = "date" | "time";

type PostEventFieldProps = {
  value: Date | null;
  onChange: (date: Date) => void;
  errorText?: string;
} & UnistylesVariants<typeof styles>;

export const PostEventField = ({
  value,
  onChange,
  errorText,
  appearance,
}: PostEventFieldProps) => {
  styles.useVariants({ appearance });
  const { t, i18n } = useTranslation();
  const date = value ?? new Date();
  const locale = i18n.resolvedLanguage ?? "en";

  const handleChange = (_event: DateTimePickerChangeEvent, next: Date) =>
    onChange(next);

  // Android has no inline picker: rendering one opens a dialog, so open it on demand
  const openAndroidPicker = (mode: PickerMode) =>
    DateTimePickerAndroid.open({
      value: date,
      mode,
      minimumDate: mode === "date" ? new Date() : undefined,
      onValueChange: handleChange,
    });

  // Android has no inline picker, so a whole row opens its dialog, as the birth date field does: the
  // value in white with a calendar or clock icon. iOS shows its compact picker beside the label
  const renderRow = (mode: PickerMode, label: string, isDivided: boolean) => {
    const handleAndroidPress = () => openAndroidPicker(mode);
    return Platform.OS === "android" ? (
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={handleAndroidPress}
        style={[styles.row, isDivided && styles.divided]}
      >
        <UIText weight="medium">{label}</UIText>
        <View style={styles.value}>
          <UIText color={value ? "white" : "secondary"}>
            {value
              ? new Intl.DateTimeFormat(locale, {
                  dateStyle: mode === "date" ? "medium" : undefined,
                  timeStyle: mode === "time" ? "short" : undefined,
                }).format(value)
              : "—"}
          </UIText>
          <Icon
            name={mode === "date" ? "calendar" : "timer"}
            size={18}
            uniProps={(theme) => ({ color: theme.colors.white60 })}
          />
        </View>
      </UIPressable>
    ) : (
      <View style={[styles.row, isDivided && styles.divided]}>
        <UIText weight="medium">{label}</UIText>
        <DateTimePicker
          value={date}
          mode={mode}
          minimumDate={mode === "date" ? new Date() : undefined}
          themeVariant="dark"
          onValueChange={handleChange}
        />
      </View>
    );
  };

  return (
    <View style={styles.field}>
      <UIText
        size={appearance === "input" ? "xs" : "sm"}
        weight="semibold"
        color={appearance === "input" ? "secondary" : "soft"}
        style={styles.label}
      >
        {t("postComposer.eventDetails")}
      </UIText>
      <UIGlass radius={appearance === "input" ? 12 : 16} style={styles.card}>
        {renderRow("date", t("postComposer.date"), false)}
        {renderRow("time", t("postComposer.time"), true)}
      </UIGlass>
      {errorText ? (
        <UIText size="sm" weight="semibold" color="error">
          {errorText}
        </UIText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.vs(8),
  },
  label: {
    paddingHorizontal: theme.s(4),
    variants: {
      appearance: {
        // a caption like UIInput's, flush with the fields around it
        input: { paddingHorizontal: 0 },
      },
    },
  },
  card: {
    paddingHorizontal: theme.s(16),
    variants: {
      appearance: {
        // the look of UIInput's field, for forms made of inputs such as a chat event
        input: {
          borderWidth: 1,
          borderRadius: theme.vs(12),
          borderColor: theme.colors.white12,
          backgroundColor: theme.colors.white3,
          paddingHorizontal: theme.s(14),
        },
      },
    },
  },
  row: {
    minHeight: theme.vs(52),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  value: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.white5,
  },
}));
