import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Meetup } from "@/@types";
import { UIText } from "@/ui";
import { meetupPeople } from "@/utils";
import { MeetupPersonRow } from "./MeetupPersonRow";

type MeetupPeopleProps = {
  meetup: Meetup;
  isMine: boolean;
};

// who goes; before the student is accepted only the organizer and how many more. The organizer can remove someone
export const MeetupPeople = ({ meetup, isMine }: MeetupPeopleProps) => {
  const { t } = useTranslation();
  const students = meetupPeople(meetup);
  // a participant sees everyone but the blocked ones, so nobody is announced as hidden there
  const hidden = meetup.joined ? 0 : meetup.participantCount - students.length;

  return (
    <View>
      {students.map((student) => (
        <MeetupPersonRow
          key={student.id}
          meetup={meetup}
          student={student}
          isMine={isMine}
        />
      ))}
      {hidden > 0 ? (
        <UIText color="secondary" style={styles.note}>
          {t("meetups.hiddenPeople", { count: hidden })}
        </UIText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  note: { paddingVertical: theme.vs(8) },
}));
