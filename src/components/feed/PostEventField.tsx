import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";
import { useTranslation } from "react-i18next";
import { Keyboard, Platform, View } from "react-native";
import { StyleSheet, type UnistylesVariants } from "react-native-unistyles";
import { Icon, UIPressable, UIText } from "@/ui";

type PickerMode = "date" | "time" | "end";

type PostEventFieldProps = {
  /** above the date; "Event details" by default */
  label?: string;
  value: Date | null;
  onChange: (date: Date) => void;
  /** when it ends; with onEndChange, adds a row with the hour of the end */
  endValue?: Date | null;
  onEndChange?: (date: Date) => void;
  errorText?: string;
  /** the last day that can be picked */
  maximumDate?: Date;
} & UnistylesVariants<typeof styles>;

export const PostEventField = ({
  label,
  value,
  onChange,
  endValue,
  onEndChange,
  errorText,
  maximumDate,
  appearance,
}: PostEventFieldProps) => {
  styles.useVariants({ appearance });
  const { t, i18n } = useTranslation();
  const date = value ?? new Date();
  const locale = i18n.resolvedLanguage ?? "en";

  const handleChange = (_event: DateTimePickerChangeEvent, next: Date) =>
    onChange(next);
  const handleEndChange = (_event: DateTimePickerChangeEvent, next: Date) =>
    onEndChange?.(next);
  const startLabel = t(onEndChange ? "meetups.from" : "postComposer.time");
  // an end past midnight says which day it is
  const endLabel =
    endValue && endValue.toDateString() !== date.toDateString()
      ? `${t("meetups.to")} · ${new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(endValue)}`
      : t("meetups.to");

  // Android has no inline picker: rendering one opens a dialog, so open it on demand
  const openAndroidPicker = (mode: PickerMode) =>
    DateTimePickerAndroid.open({
      value: mode === "end" ? (endValue ?? date) : date,
      mode: mode === "date" ? "date" : "time",
      minimumDate: mode === "date" ? new Date() : undefined,
      maximumDate: mode === "date" ? maximumDate : undefined,
      onValueChange: mode === "end" ? handleEndChange : handleChange,
    });

  // Android has no inline picker, so a field like the birth date's opens its dialog: the value, or the
  // label while empty, with a calendar or clock icon, and a red border on an error
  const renderAndroidField = (mode: PickerMode, label: string) => {
    const handleAndroidPress = () => openAndroidPicker(mode);
    const shown = mode === "end" ? endValue : value;
    return (
      <UIPressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={handleAndroidPress}
        style={styles.androidField(Boolean(errorText))}
      >
        <UIText color={shown ? "white" : "secondary"}>
          {shown
            ? new Intl.DateTimeFormat(locale, {
                dateStyle: mode === "date" ? "long" : undefined,
                timeStyle: mode === "date" ? undefined : "short",
              }).format(shown)
            : label}
        </UIText>
        <Icon
          name={mode === "date" ? "calendar" : "timer"}
          size={20}
          uniProps={(theme) => ({ color: theme.colors.white60 })}
        />
      </UIPressable>
    );
  };
  // iOS compact control sits in the row; no blur and no clipping, so its popup can open.
  // Touching it leaves the text field: iOS gives a field left focused its keyboard back for a moment when the popup
  // closes, and a sheet around it stayed lifted over the bottom of the screen
  const renderRow = (mode: PickerMode, label: string, isDivided: boolean) => (
    <View style={[styles.row, isDivided && styles.divided]}>
      <UIText weight="medium">{label}</UIText>
      <View onTouchStart={Keyboard.dismiss}>
        <DateTimePicker
          value={mode === "end" ? (endValue ?? date) : date}
          mode={mode === "date" ? "date" : "time"}
          display="compact"
          locale={locale}
          minimumDate={mode === "date" ? new Date() : undefined}
          maximumDate={mode === "date" ? maximumDate : undefined}
          onValueChange={mode === "end" ? handleEndChange : handleChange}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.field}>
      <UIText
        size={appearance === "input" ? "xs" : "sm"}
        weight="semibold"
        color={appearance === "input" ? "secondary" : "soft"}
        style={styles.label}
      >
        {label ?? t("postComposer.eventDetails")}
      </UIText>
      {Platform.OS === "android" ? (
        <>
          {renderAndroidField("date", t("postComposer.date"))}
          {renderAndroidField("time", startLabel)}
          {onEndChange ? renderAndroidField("end", endLabel) : null}
        </>
      ) : (
        <View style={styles.card}>
          {renderRow("date", t("postComposer.date"), false)}
          {renderRow("time", startLabel, true)}
          {onEndChange ? renderRow("end", endLabel, true) : null}
        </View>
      )}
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
    borderWidth: 1,
    borderRadius: theme.vs(16),
    borderColor: theme.colors.white10,
    backgroundColor: theme.colors.white3,
    variants: {
      appearance: {
        // the look of UIInput's field, for forms made of inputs such as a chat event
        input: {
          borderRadius: theme.vs(12),
          borderColor: theme.colors.white12,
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
  // as the birth date field on Android: looks like UIInput
  androidField: (isError: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: theme.vs(48),
    paddingHorizontal: theme.s(14),
    borderWidth: 1,
    borderRadius: theme.vs(12),
    borderColor: isError ? theme.colors.red : theme.colors.white12,
    backgroundColor: theme.colors.white3,
  }),
  divided: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.white5,
  },
}));
