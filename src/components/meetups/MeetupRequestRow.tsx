import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { MeetupJoinRequest } from "@/@types";
import { StudentRow } from "@/components/meet";
import { useMeetupRequestAnswer } from "@/hooks";
import { Icon, UIIconButton, UIText } from "@/ui";
import { apiErrorKey, authorName } from "@/utils";

type MeetupRequestRowProps = {
  meetupId: string;
  student: MeetupJoinRequest["student"];
  /** no places left: nobody can be accepted */
  isFull: boolean;
};

// one who asks to join; answered, the row stays and shows the answer, so the next one does not jump under the finger
export const MeetupRequestRow = ({
  meetupId,
  student,
  isFull,
}: MeetupRequestRowProps) => {
  const { t } = useTranslation();
  const { acceptRequest, declineRequest, isAccepted, isDeclined } =
    useMeetupRequestAnswer(meetupId, student.id);
  const name = authorName(student) || t("apiState.student");

  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const handleAcceptPress = () => acceptRequest().catch(showError);
  const handleDeclinePress = () => declineRequest().catch(showError);

  return (
    <View style={styles.row}>
      <View style={styles.student}>
        <StudentRow student={student} />
      </View>
      {isAccepted || isDeclined ? (
        <UIText weight="semibold" color={isAccepted ? "success" : "secondary"}>
          {t(
            isAccepted ? "meetups.requestAccepted" : "meetups.requestDeclined",
          )}
        </UIText>
      ) : (
        <>
          <UIIconButton
            size="lg"
            accessibilityRole="button"
            accessibilityLabel={t("meetups.decline", { name })}
            onPress={handleDeclinePress}
            style={styles.decline}
          >
            <Icon name="x" size={20} />
          </UIIconButton>
          <UIIconButton
            size="lg"
            accessibilityRole="button"
            accessibilityLabel={t("meetups.accept", { name })}
            disabled={isFull}
            onPress={handleAcceptPress}
            style={styles.accept}
          >
            <Icon
              name="check"
              size={20}
              uniProps={(theme) => ({ color: theme.colors.ink })}
            />
          </UIIconButton>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  student: { flex: 1 },
  decline: {
    borderRadius: theme.vs(22),
    backgroundColor: theme.colors.white8,
  },
  accept: {
    borderRadius: theme.vs(22),
    backgroundColor: theme.colors.white,
  },
}));
