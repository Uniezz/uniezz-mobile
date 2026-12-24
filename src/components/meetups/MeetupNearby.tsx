import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MeetupPoint } from "@/@types";
import { useMeetups } from "@/hooks";
import { showMeetup } from "@/store";
import { Icon, UIPressable, UIText } from "@/ui";
import {
  meetupBoxAround,
  meetupPinKind,
  meetupPinLabel,
  nearestMeetups,
} from "@/utils";
import { MeetupPinIcon } from "./MeetupPinIcon";

type MeetupNearbyProps = {
  /** the meetup the student cannot go to */
  meetupId: string;
  point: MeetupPoint;
};

// up to three open meetups around one the student cannot go to
export const MeetupNearby = ({ meetupId, point }: MeetupNearbyProps) => {
  const { t, i18n } = useTranslation();
  const { data } = useMeetups(meetupBoxAround(point));
  const pins = nearestMeetups(data?.items ?? [], point, meetupId);
  if (!pins.length) return null;

  return (
    <View>
      <UIText color="secondary">{t("meetups.nearby")}</UIText>
      {pins.map((pin) => {
        const handlePress = () => showMeetup(pin.id);
        const when = meetupPinLabel(
          pin.startsAt,
          "all",
          i18n.resolvedLanguage ?? "en",
          t,
        );
        const places = t("meetups.freePlaces", {
          count: pin.capacity - pin.participantCount,
        });
        return (
          <UIPressable
            key={pin.id}
            accessibilityRole="button"
            onPress={handlePress}
            style={styles.row}
          >
            <MeetupPinIcon look={{ kind: meetupPinKind(pin) }} />
            <View style={styles.text}>
              <UIText size="rg" weight="semibold">
                {pin.goal}
              </UIText>
              <UIText size="sm" color="secondary">
                {`${when} · ${places}`}
              </UIText>
            </View>
            <Icon
              name="chevron-right"
              size={18}
              uniProps={(theme) => ({ color: theme.colors.white40 })}
            />
          </UIPressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
    // the picture leaves room for the badge around the pin
    marginLeft: -theme.s(8),
  },
  text: {
    flex: 1,
    gap: theme.vs(2),
  },
}));
