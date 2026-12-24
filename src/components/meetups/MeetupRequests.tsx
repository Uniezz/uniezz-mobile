import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Meetup } from "@/@types";
import { useMeetupRequests } from "@/hooks";
import { UIButton, UIQueryError, UISkeletonRow, UIText } from "@/ui";
import { formatCompactCount } from "@/utils";
import { MeetupRequestRow } from "./MeetupRequestRow";

type MeetupRequestsProps = {
  meetup: Meetup;
};

// who asks to join
export const MeetupRequests = ({ meetup }: MeetupRequestsProps) => {
  const { t } = useTranslation();
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMeetupRequests(meetup.id);
  const requests = data?.pages.flatMap((page) => page.items ?? []) ?? [];
  const isFull = meetup.participantCount >= meetup.capacity;
  const handleMorePress = () => fetchNextPage();

  if (isPending) return <UISkeletonRow count={2} />;
  if (isError)
    return <UIQueryError message={t("apiState.error")} onRetry={refetch} />;
  if (!requests.length)
    return (
      <UIText color="secondary" style={styles.note}>
        {t("meetups.noRequests")}
      </UIText>
    );

  return (
    <View>
      {requests.map(({ student }) => (
        <MeetupRequestRow
          key={student.id}
          meetupId={meetup.id}
          student={student}
          isFull={isFull}
        />
      ))}
      {hasNextPage ? (
        <UIButton
          type="secondary"
          loading={isFetchingNextPage}
          onPress={handleMorePress}
        >
          <UIText weight="semibold">{t("apiState.loadMore")}</UIText>
        </UIButton>
      ) : null}
      <UIText
        size="sm"
        color={isFull ? "amber" : "secondary"}
        style={styles.note}
      >
        {isFull
          ? t("meetups.requestsFull", {
              count: meetup.participantCount,
              capacity: formatCompactCount(meetup.capacity),
            })
          : t("meetups.requestsHint")}
      </UIText>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  note: { paddingVertical: theme.vs(8) },
}));
