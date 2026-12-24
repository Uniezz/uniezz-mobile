import {
  type BottomSheetModal,
  BottomSheetView,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIBottomSheet, UIButton, UIText } from "@/ui";
import { MEETUP_LEGEND } from "@/utils";
import { MeetupPinIcon } from "./MeetupPinIcon";

type MeetupLegendSheetProps = {
  ref: Ref<BottomSheetModal>;
};

// what the pins mean, opened from the map's header
export const MeetupLegendSheet = ({ ref }: MeetupLegendSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const handleOkPress = () => dismiss();

  return (
    <UIBottomSheet ref={ref} isDetached>
      <BottomSheetView style={styles.content}>
        <UIText size="lg" weight="semibold">
          {t("meetups.legendTitle")}
        </UIText>
        <View>
          {MEETUP_LEGEND.map(([look, label]) => (
            <View key={label} style={styles.row}>
              <MeetupPinIcon look={look} />
              <UIText weight="medium" style={styles.label}>
                {t(label)}
              </UIText>
            </View>
          ))}
        </View>
        <UIButton accessibilityRole="button" onPress={handleOkPress}>
          <UIText weight="semibold" color="black">
            {t("meetups.legendOk")}
          </UIText>
        </UIButton>
      </BottomSheetView>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme) => ({
  content: {
    gap: theme.vs(12),
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(4),
    paddingBottom: theme.vs(16),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    // the picture leaves room for the badge around the pin
    marginLeft: -theme.s(8),
  },
  label: { flex: 1 },
}));
