import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { Meetup } from "@/@types";
import { useCancelMeetup, useLeaveMeetup } from "@/hooks";
import { Icon, UIAlert, UIIconButton } from "@/ui";
import { apiErrorKey, isMeetupOver } from "@/utils";

type MeetupCardActionsProps = {
  meetup: Meetup;
  isMine: boolean;
  onReportPress: () => void;
};

// the red buttons in a card's header, as on a group's settings: the organizer cancels, the others report and
// leave. Canceling and leaving ask first
export const MeetupCardActions = ({
  meetup,
  isMine,
  onReportPress,
}: MeetupCardActionsProps) => {
  const { t } = useTranslation();
  const { cancelMeetup } = useCancelMeetup(meetup.id);
  const { leaveMeetup } = useLeaveMeetup(meetup.id);
  const isOver = isMeetupOver(meetup);

  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const confirmCancel = () => cancelMeetup().catch(showError);
  const confirmLeave = () => leaveMeetup().catch(showError);
  const handleCancelPress = () =>
    UIAlert.show(t("meetups.cancelTitle"), t("meetups.cancelDescription"), [
      { text: t("meetups.keep"), style: "cancel" },
      {
        text: t("meetups.cancel"),
        style: "destructive",
        onPress: confirmCancel,
      },
    ]);
  const handleLeavePress = () =>
    UIAlert.show(t("meetups.leaveTitle"), t("meetups.leaveDescription"), [
      { text: t("meetups.stay"), style: "cancel" },
      {
        text: t("meetups.leave"),
        style: "destructive",
        onPress: confirmLeave,
      },
    ]);

  if (isMine)
    return isOver ? null : (
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("meetups.cancel")}
        onPress={handleCancelPress}
      >
        <Icon
          name="trash"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.red })}
        />
      </UIIconButton>
    );
  return (
    <>
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("report.meetup")}
        onPress={onReportPress}
      >
        <Icon
          name="flag"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.red })}
        />
      </UIIconButton>
      {meetup.joined && !isOver ? (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("meetups.leave")}
          onPress={handleLeavePress}
        >
          <Icon
            name="log-out"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.red })}
          />
        </UIIconButton>
      ) : null}
    </>
  );
};
