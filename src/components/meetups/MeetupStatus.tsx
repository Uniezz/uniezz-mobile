import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Meetup } from "@/@types";
import { UIText } from "@/ui";
import { MEETUP_CHIPS, meetupPhase, meetupPinKind } from "@/utils";

type MeetupStatusProps = {
  meetup: Meetup;
  isMine: boolean;
};

// the chip beside the date: what is going on with the meetup, else what the student has to do with it
export const MeetupStatus = ({ meetup, isMine }: MeetupStatusProps) => {
  const { t } = useTranslation();
  const phase = meetupPhase(meetup);
  const chip =
    MEETUP_CHIPS[
      phase === "upcoming"
        ? meetupPinKind({
            ...meetup,
            mine: isMine,
            requested: meetup.requestStatus === "pending",
          })
        : phase
    ];
  if (!chip) return null;

  return (
    <View style={styles.chip}>
      <UIText size="sm" weight="semibold" color={chip.color}>
        {t(chip.label)}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  chip: {
    // level with the first line of the row
    marginTop: -theme.vs(3),
    paddingVertical: theme.vs(5),
    paddingHorizontal: theme.s(11),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.white8,
  },
}));
