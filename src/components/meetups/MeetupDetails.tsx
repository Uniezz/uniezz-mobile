import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Meetup, MeetupCardPage } from "@/@types";
import { StudentRow } from "@/components/meet";
import { UIAvatar, UIButton, UIText } from "@/ui";
import {
  formatCompactCount,
  meetupPeople,
  meetupWhen,
  openInMaps,
} from "@/utils";
import { MeetupFact } from "./MeetupFact";
import { MeetupNearby } from "./MeetupNearby";
import { MeetupStatus } from "./MeetupStatus";

type MeetupDetailsProps = {
  meetup: Meetup;
  isMine: boolean;
  onPagePress: (page: MeetupCardPage) => void;
};

// the first page of a meetup's card. Before the student is accepted the place is a 300 m area, and only the
// organizer is shown of those who go
export const MeetupDetails = ({
  meetup,
  isMine,
  onPagePress,
}: MeetupDetailsProps) => {
  const { t, i18n } = useTranslation();
  const when = meetupWhen(meetup, i18n.resolvedLanguage ?? "en", t);
  const faces = meetupPeople(meetup).slice(0, 3);

  const handlePeoplePress = () => onPagePress("people");
  const handleRequestsPress = () => onPagePress("requests");
  const handleRoutePress = () =>
    openInMaps(
      meetup.exactLatitude ?? meetup.latitude,
      meetup.exactLongitude ?? meetup.longitude,
      meetup.place ?? meetup.goal,
    );

  if (meetup.requestStatus === "refused" && !meetup.joined)
    return (
      <View style={styles.refused}>
        <UIText>{t("meetups.refused")}</UIText>
        <MeetupNearby meetupId={meetup.id} point={meetup} />
      </View>
    );

  return (
    <View>
      {isMine && meetup.requestCount > 0 ? (
        <MeetupFact
          icon="user-plus"
          title={t("meetups.requests", { count: meetup.requestCount })}
          trailing={<View style={styles.dot} />}
          onPress={handleRequestsPress}
        />
      ) : null}
      {meetup.joined || meetup.official ? null : (
        <StudentRow student={meetup.author} note={t("meetups.organizes")} />
      )}
      <MeetupFact
        icon="calendar"
        title={when.title}
        detail={when.detail}
        trailing={<MeetupStatus meetup={meetup} isMine={isMine} />}
      />
      <MeetupFact
        icon="users"
        title={t("meetups.places", {
          count: meetup.participantCount,
          capacity: formatCompactCount(meetup.capacity),
        })}
        trailing={
          <View style={styles.faces}>
            {faces.map((student) => (
              <UIAvatar
                key={student.id}
                size="sm"
                imageSrc={student.avatarUrl}
                style={styles.face}
              />
            ))}
          </View>
        }
        // nobody to show yet on an official meetup the student has not joined
        onPress={faces.length ? handlePeoplePress : undefined}
      />
      {meetup.place ? (
        <MeetupFact
          icon="map-pin"
          title={meetup.place}
          isLong
          trailing={
            <UIButton
              size="sm"
              type="secondary"
              accessibilityRole="button"
              onPress={handleRoutePress}
              style={styles.route}
            >
              <UIText size="sm" weight="semibold">
                {t("meetups.route")}
              </UIText>
            </UIButton>
          }
        />
      ) : (
        <MeetupFact
          icon="map-pin"
          title={t("meetups.placeApprox")}
          detail={t("meetups.placeHidden")}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  refused: { gap: theme.vs(12) },
  dot: {
    width: theme.vs(10),
    height: theme.vs(10),
    borderRadius: theme.vs(5),
    backgroundColor: theme.colors.red,
  },
  faces: { flexDirection: "row" },
  // the faces overlap
  face: { marginLeft: -theme.s(8) },
  route: {
    width: "auto",
    paddingHorizontal: theme.s(14),
  },
}));
