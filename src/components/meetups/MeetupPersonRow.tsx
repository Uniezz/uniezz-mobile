import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Meetup } from "@/@types";
import { StudentRow } from "@/components/meet";
import { useMyProfile, useRemoveParticipant } from "@/hooks";
import { Icon, UIAlert, UIIconButton } from "@/ui";
import { apiErrorKey, authorName, isMeetupOver } from "@/utils";

type MeetupPersonRowProps = {
  meetup: Meetup;
  student: Meetup["author"];
  /** the viewer organizes the meetup and can remove the others */
  isMine: boolean;
};

// one of those who go to a meetup
export const MeetupPersonRow = ({
  meetup,
  student,
  isMine,
}: MeetupPersonRowProps) => {
  const { t } = useTranslation();
  const { data: me } = useMyProfile();
  const { removeParticipant } = useRemoveParticipant(meetup.id);
  const name = authorName(student) || t("apiState.student");
  const isMe = student.id === me?.id;
  const notes = [
    isMe && t("meetups.you"),
    student.id === meetup.author.id && t("meetups.organizes"),
  ].filter(Boolean);
  const canRemove = isMine && !isMe && !isMeetupOver(meetup);

  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const confirmRemove = () => removeParticipant(student.id).catch(showError);
  const handleRemovePress = () =>
    UIAlert.show(
      t("meetups.removeTitle"),
      t("meetups.removeDescription", { name }),
      [
        { text: t("meetups.keep"), style: "cancel" },
        {
          text: t("meetups.remove"),
          style: "destructive",
          onPress: confirmRemove,
        },
      ],
    );

  return (
    <View style={styles.row}>
      <View style={styles.student}>
        <StudentRow student={student} note={notes.join(" · ") || undefined} />
      </View>
      {canRemove ? (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={`${t("meetups.remove")}: ${name}`}
          onPress={handleRemovePress}
        >
          <Icon
            name="user-minus"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.white60 })}
          />
        </UIIconButton>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  student: { flex: 1 },
});
