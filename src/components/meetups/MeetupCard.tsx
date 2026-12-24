import {
  BottomSheetFooter,
  type BottomSheetFooterProps,
  type BottomSheetModal,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Portal, PortalHost } from "@gorhom/portal";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MeetupCardPage, MeetupPin, MeetupPoint } from "@/@types";
import { ReportSheet } from "@/components/report";
import { isMeetupGone, useMeetup, useMyProfile } from "@/hooks";
import { closeMeetup, useMeetupStore } from "@/store";
import { UIBottomSheet, UIQueryError, UIText } from "@/ui";
import { formatCompactCount, MEETUP_CARD_FOOTER_HOST } from "@/utils";
import { MeetupActions } from "./MeetupActions";
import { MeetupCardActions } from "./MeetupCardActions";
import { MeetupCardHeader } from "./MeetupCardHeader";
import { MeetupCardSkeleton } from "./MeetupCardSkeleton";
import { MeetupDetails } from "./MeetupDetails";
import { MeetupNearby } from "./MeetupNearby";
import { MeetupPeople } from "./MeetupPeople";
import { MeetupRequests } from "./MeetupRequests";

type MeetupCardProps = {
  /** the open meetup's pin, when the map has it: its goal and time show while the rest loads */
  pin?: MeetupPin;
  /** where the map is, to offer other meetups when this one is gone */
  point: MeetupPoint;
};

// a meetup's card, floating over the map: what, when, how many go and where, with who goes and who asks as pages
// inside it. Which meetup is open is in useMeetupStore, so a push opens it too
export const MeetupCard = ({ pin, point }: MeetupCardProps) => {
  const { t } = useTranslation();
  const sheetRef = useRef<BottomSheetModal>(null);
  const reportRef = useRef<BottomSheetModal>(null);
  const id = useMeetupStore((state) => state.id);
  const isAccepted = useMeetupStore((state) => state.isAccepted);
  // another meetup opens on its first page
  const [opened, setOpened] = useState<{ id: string; page: MeetupCardPage }>();
  const page = opened && opened.id === id ? opened.page : "details";
  const { data: meetup, isError, error, refetch } = useMeetup(id);
  const { data: me } = useMyProfile();
  const isGone = isError && isMeetupGone(error);
  const isMine = !!meetup && meetup.author.id === me?.id;

  useEffect(() => {
    // the id is set from the map, a push or a new meetup. Never dismiss() here: on a closed sheet it breaks gorhom's
    if (id) sheetRef.current?.present();
  }, [id]);

  const handlePagePress = (next: MeetupCardPage) => {
    if (id) setOpened({ id, page: next });
  };
  const handleClosePress = () => sheetRef.current?.dismiss();
  const handleReportPress = () => reportRef.current?.present();
  // the first page is titled by the goal, known from the pin before the rest loads
  const titles: Record<MeetupCardPage, string> = {
    details: meetup?.goal ?? pin?.goal ?? "",
    people: t("meetups.places", {
      count: meetup?.participantCount ?? 0,
      capacity: formatCompactCount(meetup?.capacity ?? 0),
    }),
    requests: t("meetups.requestsTitle"),
  };
  const pages: Record<MeetupCardPage, ReactNode> | undefined = meetup && {
    details: (
      <MeetupDetails
        meetup={meetup}
        isMine={isMine}
        onPagePress={handlePagePress}
      />
    ),
    people: <MeetupPeople meetup={meetup} isMine={isMine} />,
    requests: <MeetupRequests meetup={meetup} />,
  };
  const handleBackPress =
    page === "details" ? undefined : () => handlePagePress("details");

  return (
    <>
      <UIBottomSheet
        ref={sheetRef}
        isDetached
        // the map behind shows where the meetup is
        isDimmed={false}
        footerComponent={CardFooter}
        onDismiss={closeMeetup}
      >
        <BottomSheetScrollView
          key={`${id}${page}`}
          enableFooterMarginAdjustment
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {isAccepted && meetup?.joined && page === "details" ? (
            <View style={styles.accepted}>
              <UIText weight="semibold" color="success">
                {t("meetups.accepted")}
              </UIText>
            </View>
          ) : null}
          <MeetupCardHeader
            title={isGone ? t("meetups.gone") : titles[page]}
            onBackPress={handleBackPress}
            actions={
              meetup && !isGone && page === "details" ? (
                <MeetupCardActions
                  meetup={meetup}
                  isMine={isMine}
                  onReportPress={handleReportPress}
                />
              ) : null
            }
            onClosePress={handleClosePress}
          />
          {isGone && id ? (
            <MeetupNearby meetupId={id} point={point} />
          ) : pages ? (
            pages[page]
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : (
            <MeetupCardSkeleton pin={pin} />
          )}
        </BottomSheetScrollView>
        {meetup && !isGone && page !== "requests" ? (
          <Portal hostName={MEETUP_CARD_FOOTER_HOST}>
            <View style={styles.footer}>
              <MeetupActions key={meetup.id} meetup={meetup} />
            </View>
          </Portal>
        ) : null}
      </UIBottomSheet>
      <ReportSheet ref={reportRef} targetId={id ?? ""} targetType="meetup" />
    </>
  );
};

// the buttons stay under a long list; they are drawn by the card and only shown here
const CardFooter = (props: BottomSheetFooterProps) => (
  <BottomSheetFooter {...props}>
    <PortalHost name={MEETUP_CARD_FOOTER_HOST} />
  </BottomSheetFooter>
);

const styles = StyleSheet.create((theme) => ({
  content: {
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(12),
  },
  accepted: {
    padding: theme.vs(12),
    marginBottom: theme.vs(6),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.green15,
  },
  // fades a long list out behind the button; rounded as the card, whose corners it would cover
  footer: {
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(12),
    paddingBottom: theme.vs(16),
    borderBottomLeftRadius: theme.vs(28),
    borderBottomRightRadius: theme.vs(28),
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.surface0}, ${theme.colors.surface} 30%)`,
  },
}));
