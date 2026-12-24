import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import type { MeetupBox, MeetupRequest } from "@/@types";
import { $api, ApiRequestError } from "@/api";
import { showMeetup } from "@/store";
import { idempotencyKey, isOfflineError, openTab } from "@/utils";

// the meetups on the visible map that start before `to`. The
// previous pins stay while a moved map loads, instead of blinking off, and when it fails to
export const useMeetups = (box: MeetupBox, to?: string) => {
  const queryClient = useQueryClient();
  const query = $api.useQuery(
    "get",
    "/meetups",
    { params: { query: { ...box, to } } },
    {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      placeholderData: keepPreviousData,
      // the map says it itself, over the pins
      meta: { hasOwnError: true },
    },
  );
  // of any area, but under the same filter: "today" must not show next week's
  const lastLoaded = () =>
    queryClient
      .getQueriesData<NonNullable<typeof query.data>>({
        queryKey: ["get", "/meetups"],
        predicate: ({ queryKey: [, , init] }) =>
          (init as { params: { query: { to?: string } } }).params.query.to ===
          to,
      })
      .findLast(([, data]) => data)?.[1];
  return {
    ...query,
    data: query.data ?? (query.isError ? lastLoaded() : undefined),
  };
};

// runs while a card is open
export const useMeetup = (id: string | null) =>
  $api.useQuery(
    "get",
    "/meetups/{id}",
    { params: { path: { id: id ?? "" } } },
    {
      enabled: Boolean(id),
      staleTime: 0,
      gcTime: 5 * 60_000,
      // gone or hidden from this student: asking again changes nothing
      retry: (failures, error: unknown) => !isMeetupGone(error) && failures < 3,
    },
  );

// deleted, or its author and the student blocked one another
export const isMeetupGone = (error: unknown) =>
  error instanceof ApiRequestError && error.status === 404;

// who asks to join, first come first, for the author; always asked again when the page opens
export const useMeetupRequests = (id: string) =>
  $api.useInfiniteQuery(
    "get",
    "/meetups/{id}/requests",
    { params: { path: { id }, query: { limit: 50 } } },
    {
      staleTime: 0,
      gcTime: 5 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// after a mutation a meetup's card and every map that may show it change together. The list of requests is left
// alone: its page keeps showing the answers just given. A refusal refetches too, as the screen was out of date; without
// a connection a refetch would only keep the button spinning through its retries
const useRefreshMeetup = (id: string) => {
  const queryClient = useQueryClient();
  return (_data: unknown, error: unknown) =>
    isOfflineError(error)
      ? undefined
      : Promise.all(
          [
            ["get", "/meetups/{id}", { params: { path: { id } } }],
            ["get", "/meetups"],
          ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        );
};

export function useCreateMeetup() {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, isError, variables } = $api.useMutation(
    "post",
    "/meetups",
    {
      meta: { analyticsAction: "meetup_create" },
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: ["get", "/meetups"] }),
    },
  );
  return {
    // the same meetup sent again after an error keeps its key, so the server does not make a second one
    createMeetup: (body: MeetupRequest) =>
      mutateAsync({
        body,
        params:
          isError && JSON.stringify(variables.body) === JSON.stringify(body)
            ? variables.params
            : { header: { "Idempotency-Key": idempotencyKey() } },
      }),
    isPending,
  };
}

// asks the author, or joins an official meetup at once.
export function useJoinMeetup(id: string) {
  const onSettled = useRefreshMeetup(id);
  const { mutate, isPending, error, reset } = $api.useMutation(
    "put",
    "/meetups/{id}/participation",
    {
      meta: { analyticsAction: "meetup_join" },
      onSettled,
    },
  );
  return {
    joinMeetup: () => mutate({ params: { path: { id } } }),
    isPending,
    error,
    reset,
  };
}

// leaves, or takes back a request not answered yet
export function useLeaveMeetup(id: string) {
  const onSettled = useRefreshMeetup(id);
  const { mutateAsync, isPending } = $api.useMutation(
    "delete",
    "/meetups/{id}/participation",
    {
      meta: { analyticsAction: "meetup_leave" },
      onSettled,
    },
  );
  return {
    leaveMeetup: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

export function useCancelMeetup(id: string) {
  const onSettled = useRefreshMeetup(id);
  const { mutateAsync, isPending } = $api.useMutation(
    "delete",
    "/meetups/{id}",
    {
      meta: { analyticsAction: "meetup_cancel" },
      onSettled,
    },
  );
  return {
    cancelMeetup: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

// the author's answer to one request, shown at once: it counts while it is sent, and a failed one is taken back
export function useMeetupRequestAnswer(id: string, userId: string) {
  const onSettled = useRefreshMeetup(id);
  const accept = $api.useMutation(
    "put",
    "/meetups/{id}/participants/{userId}",
    { meta: { analyticsAction: "meetup_request_accept" }, onSettled },
  );
  const decline = $api.useMutation(
    "delete",
    "/meetups/{id}/requests/{userId}",
    { meta: { analyticsAction: "meetup_request_decline" }, onSettled },
  );
  const variables = { params: { path: { id, userId } } };
  return {
    acceptRequest: () => accept.mutateAsync(variables),
    declineRequest: () => decline.mutateAsync(variables),
    isAccepted: accept.isPending || accept.isSuccess,
    isDeclined: decline.isPending || decline.isSuccess,
  };
}

export function useRemoveParticipant(id: string) {
  const onSettled = useRefreshMeetup(id);
  const { mutateAsync } = $api.useMutation(
    "delete",
    "/meetups/{id}/participants/{userId}",
    {
      meta: { analyticsAction: "meetup_participant_remove" },
      onSettled,
    },
  );
  return {
    removeParticipant: (userId: string) =>
      mutateAsync({ params: { path: { id, userId } } }),
  };
}

// opens a meetup's card on the map from anywhere, such as a push
export const openMeetup = (id: string, isAccepted = false) => {
  openTab("/(tabs)/meet/map");
  showMeetup(id, isAccepted);
};
