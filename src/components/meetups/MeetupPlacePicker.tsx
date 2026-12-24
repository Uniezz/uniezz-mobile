import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIButton, UIText } from "@/ui";
import { MeetupMapPanel } from "./MeetupMapPanel";

type MeetupPlacePickerProps = {
  /** the pressed place labelled on the map, such as a café */
  name?: string;
  onConfirm: () => void;
};

// over the meetups map while a new meetup's place is picked: a pin fixed in the centre, the map moves under it,
// and a panel above the tab bar that confirms the place
export const MeetupPlacePicker = ({
  name,
  onConfirm,
}: MeetupPlacePickerProps) => {
  const { t } = useTranslation();

  return (
    <>
      <View pointerEvents="none" style={styles.pin}>
        <View style={styles.pinHead}>
          <Icon
            name="map-pin"
            size={22}
            uniProps={(theme) => ({ color: theme.colors.ink })}
          />
        </View>
        <View style={styles.pinStem} />
      </View>
      <MeetupMapPanel>
        <UIText
          weight={name ? "semibold" : undefined}
          numberOfLines={2}
          style={styles.name}
        >
          {name ?? t("meetups.pickHint")}
        </UIText>
        <UIButton accessibilityRole="button" onPress={onConfirm}>
          <UIText weight="semibold" color="black">
            {t("meetups.pickConfirm")}
          </UIText>
        </UIButton>
      </MeetupMapPanel>
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  // its bottom, the stem's tip, is the centre of the map
  pin: {
    position: "absolute",
    bottom: "50%",
    alignSelf: "center",
    alignItems: "center",
  },
  pinHead: {
    width: theme.vs(44),
    height: theme.vs(44),
    borderRadius: theme.vs(22),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.white,
  },
  pinStem: {
    width: theme.s(3),
    height: theme.vs(16),
    backgroundColor: theme.colors.white,
  },
  name: {
    textAlign: "center",
  },
}));
