import { useTranslation } from "react-i18next";
import type { MeetupPin } from "@/@types";
import { UISkeletonRow } from "@/ui";
import { meetupWhen } from "@/utils";
import { MeetupFact } from "./MeetupFact";

type MeetupCardSkeletonProps = {
  /** the meetup's pin, when the map has it: its time shows already */
  pin?: MeetupPin;
};

// a meetup's card while it loads
export const MeetupCardSkeleton = ({ pin }: MeetupCardSkeletonProps) => {
  const { t, i18n } = useTranslation();
  const when = pin && meetupWhen(pin, i18n.resolvedLanguage ?? "en", t);

  return (
    <>
      <UISkeletonRow avatarSize="lg" />
      {when ? (
        <MeetupFact icon="calendar" title={when.title} detail={when.detail} />
      ) : null}
      <UISkeletonRow count={2} avatarSize="sm" />
    </>
  );
};
