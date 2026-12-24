import {
  useBottomSheetModal,
  type BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { PoiPressEvent } from "react-native-better-maps";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { MeetupFormValues, MeetupPoint } from "@/@types";
import { PostEventField } from "@/components/feed";
import { useCreateMeetup } from "@/hooks";
import { meetupSchema } from "@/schemas";
import { UIChip, UIFormSheet, UIInput, UISlider, UIText } from "@/ui";
import {
  apiErrorKey,
  MEETUP_DURATIONS,
  MEETUP_MAX_CAPACITY,
  MEETUP_MIN_CAPACITY,
  meetupFormDefaults,
  meetupLatestStart,
} from "@/utils";
import { MeetupPlacePicker } from "./MeetupPlacePicker";

type MeetupNewProps = {
  /** off while a card opened by a push covers the picking; the form keeps its fields */
  isPicking: boolean;
  /** the pressed place labelled on the map, such as a café */
  poi: PoiPressEvent | null;
  /** the middle of the map, under the picker's pin */
  getCenter: () => Promise<MeetupPoint | undefined>;
  onCreated: (id: string) => void;
};

// a new meetup: its place is picked on the map, then the form opens over it. Closing the form goes back to picking
// with the fields kept, so the pin can be moved. Others see the pin 150–300 m off; the place shows only to those who go
export const MeetupNew = ({
  isPicking,
  poi,
  getCenter,
  onCreated,
}: MeetupNewProps) => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { createMeetup, isPending } = useCreateMeetup();
  const { control, handleSubmit, setValue, clearErrors } =
    useForm<MeetupFormValues>({
      resolver: zodResolver(meetupSchema),
      mode: "onTouched",
      defaultValues: meetupFormDefaults(),
    });

  const handlePickConfirm = async () => {
    const point = poi?.coordinate ?? (await getCenter());
    if (!point) return;
    setValue("point", point);
    // another place on the map names the field anew; the rest of the form stays
    setValue("place", poi?.name ?? "");
    clearErrors("place");
    sheetRef.current?.present();
  };
  const handleBackPress = () => dismiss();
  const handleSubmitPress = handleSubmit(
    async ({ startsAt, point, ...values }) => {
      if (!startsAt || !point) return;
      try {
        const { id } = await createMeetup({
          ...values,
          latitude: point.latitude,
          longitude: point.longitude,
          startsAt: startsAt.toISOString(),
        });
        dismiss();
        onCreated(id);
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    },
  );

  return (
    <>
      {isPicking ? (
        <MeetupPlacePicker name={poi?.name} onConfirm={handlePickConfirm} />
      ) : null}
      <UIFormSheet
        ref={sheetRef}
        title={t("meetups.new")}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        actionLabel={t("meetups.publish")}
        isActionDisabled={isPending}
        isActionLoading={isPending}
        onActionPress={handleSubmitPress}
      >
        <Controller
          control={control}
          name="goal"
          render={({ field, fieldState }) => (
            <UIInput
              isInSheet
              captionText={t("meetups.goal")}
              placeholder={t("meetups.goalPlaceholder")}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              errorText={
                fieldState.error?.message && t(fieldState.error.message)
              }
              maxChars={100}
            />
          )}
        />
        <Controller
          control={control}
          name="place"
          render={({ field, fieldState }) => (
            <UIInput
              isInSheet
              captionText={t("meetups.place")}
              placeholder={t("meetups.placePlaceholder")}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              errorText={
                fieldState.error?.message && t(fieldState.error.message)
              }
              maxChars={100}
            />
          )}
        />
        <UIText size="sm" color="secondary">
          {t("meetups.pointHint")}
        </UIText>
        <Controller
          control={control}
          name="startsAt"
          render={({ field, fieldState }) => (
            <PostEventField
              label={t("meetups.when")}
              appearance="input"
              maximumDate={meetupLatestStart()}
              value={field.value}
              onChange={field.onChange}
              errorText={
                fieldState.error?.message && t(fieldState.error.message)
              }
            />
          )}
        />
        <Controller
          control={control}
          name="durationMinutes"
          render={({ field }) => (
            <View style={styles.field}>
              <UIText size="sm" color="secondary">
                {t("meetups.duration")}
              </UIText>
              <View style={styles.chips}>
                {MEETUP_DURATIONS.map((minutes) => {
                  const handlePress = () => field.onChange(minutes);
                  return (
                    <UIChip
                      key={minutes}
                      label={t("meetups.hours", { count: minutes / 60 })}
                      selected={field.value === minutes}
                      onPress={handlePress}
                    />
                  );
                })}
              </View>
            </View>
          )}
        />
        <Controller
          control={control}
          name="capacity"
          render={({ field }) => (
            <View style={styles.field}>
              <UIText size="sm" color="secondary">
                {/* the author takes one of the places, so one fewer can join */}
                {t("meetups.capacity", { count: field.value - 1 })}
              </UIText>
              <UISlider
                minimumValue={MEETUP_MIN_CAPACITY}
                maximumValue={MEETUP_MAX_CAPACITY}
                step={1}
                value={field.value}
                onValueChange={field.onChange}
                accessibilityLabel={t("meetups.capacity", {
                  count: field.value - 1,
                })}
              />
            </View>
          )}
        />
      </UIFormSheet>
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  field: { gap: theme.vs(8) },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: theme.s(8) },
}));
