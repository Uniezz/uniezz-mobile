import { useMutation, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import {
  AndroidImportance,
  clearLastNotificationResponse,
  DEFAULT_ACTION_IDENTIFIER,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  setNotificationHandler,
  setNotificationChannelAsync,
  useLastNotificationResponse,
} from "expo-notifications";
import { type Href, router, usePathname, useSegments } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import i18n from "@/internationalization";
import { redirectSystemPath } from "@/app/+native-intent";
import { $api, markCampaignOpened, registerMyPushToken } from "@/api";
import { openLink } from "@/ui";
import {
  notificationKeys,
  openTab,
  removeFromLists,
  SHOP_HREF,
  superLikeHref,
  PERSISTED_QUERY_MAX_AGE,
} from "@/utils";
import { openConversation } from "./useChat";
import { openMeetup } from "./useMeetups";

const projectId: string | undefined =
  Constants.expoConfig?.extra?.eas?.projectId;

// the server switch for every push to the student's devices, apart from the system permission
export const useMyPushSettings = () =>
  $api.useQuery("get", "/push/settings/me", undefined, {
    staleTime: 5 * 60_000,
    // saved between launches, so it stays in the cache as long as the saved copy is used
    gcTime: PERSISTED_QUERY_MAX_AGE,
  });

// a toggle, like a follow: the menu shows the new state at once; taps queue one request each (scope),
// and only the last one refetches, so a refetch never flips it back while more wait
export function useUpdateMyPushSettings() {
  const queryClient = useQueryClient();
  const { queryKey } = $api.queryOptions("get", "/push/settings/me");
  return $api.useMutation("patch", "/push/settings/me", {
    meta: { analyticsAction: "push_settings_update" },
    scope: { id: "push-settings" },
    onMutate: async ({ body }) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(
        queryKey,
        (settings) => settings && { ...settings, ...body },
      );
    },
    onSettled: () =>
      queryClient.isMutating({
        mutationKey: ["patch", "/push/settings/me"],
      }) === 1 && queryClient.invalidateQueries({ queryKey }),
  });
}

// the in-app notifications: matches, comments, likes, follows and invites, newest first. Seen ones are
// removed, so the list holds only what is new
export const useMyNotifications = () =>
  $api.useInfiniteQuery(
    "get",
    "/push/notifications/me",
    { params: { query: { limit: 20 } } },
    {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// opened, from the list or from its push: it leaves the list at once; already gone succeeds
export function useDeleteMyNotification() {
  const queryClient = useQueryClient();
  const { mutate } = $api.useMutation("delete", "/push/notifications/{id}", {
    meta: { analyticsAction: "notification_open" },
    onMutate: ({ params }) =>
      removeFromLists<{ id: string }>(
        queryClient,
        notificationKeys,
        ({ id }) => id === params.path.id,
      ),
  });
  return {
    deleteNotification: (id: string) => mutate({ params: { path: { id } } }),
  };
}

// the header's clear-all: the list empties at once, and refetches once the server has cleared it
export function useDeleteMyNotifications() {
  const queryClient = useQueryClient();
  const { mutate, isPending } = $api.useMutation(
    "delete",
    "/push/notifications/me",
    {
      meta: { analyticsAction: "notifications_clear" },
      onMutate: () =>
        removeFromLists(queryClient, notificationKeys, () => true),
      onSettled: () =>
        queryClient.invalidateQueries({ queryKey: notificationKeys }),
    },
  );
  return { deleteNotifications: () => mutate({}), isPending };
}

// before signing out, so the device stops getting the account's pushes; already gone succeeds
export const useDeleteMyPushToken = () =>
  $api.useMutation("delete", "/push/tokens/me", {
    meta: { analyticsAction: "push_token_delete" },
  });

// the device's Expo token reaches the API after sign-in, on every start with a stored session and
// once notifications are allowed; registering on each start also covers a token Expo replaced, and
// creates the quiet Android channel for those already allowed.
// Without permission (or on a simulator, which has no token) it does nothing
export function useRegisterPushToken() {
  return useMutation({
    meta: { analyticsAction: "push_token_register" },
    mutationFn: async () => {
      const { granted } = await getPermissionsAsync();
      if (!granted) return;
      // a chat's follow-up messages come here quietly until it is read; Android takes the sound from
      // the channel, not the push, and iOS needs nothing
      if (Platform.OS === "android") {
        await setNotificationChannelAsync("quiet", {
          name: i18n.t("notifications.quietChannel"),
          importance: AndroidImportance.LOW,
          sound: null,
          enableVibrate: false,
        });
      }
      if (!projectId) return;
      const { data: token } = await getExpoPushTokenAsync({ projectId });
      await registerMyPushToken(token);
    },
  });
}

// a campaign opened from its push or the list: counted, then its link opens, a uniezz.pl page the app has
// inside it and any other in the browser. A count that failed must not keep the link from opening
export function useOpenCampaign() {
  const { t } = useTranslation();
  const { mutate } = useMutation({
    meta: { analyticsAction: "campaign_open" },
    mutationFn: markCampaignOpened,
  });
  return {
    openCampaign: (id: string, link: unknown) => {
      mutate(id);
      if (typeof link !== "string") return;
      const path = redirectSystemPath({ path: link, initial: false });
      if (path === link) return openLink(link, t);
      router.push(path as Href);
    },
  };
}

// a superlike's sender is dealt first, so the decks are dealt again; the Meet tab is already mounted under this screen
export function useOpenSuperLike() {
  const queryClient = useQueryClient();
  return {
    openSuperLike: (mode: unknown) => {
      queryClient.invalidateQueries({ queryKey: ["connections", "discover"] });
      openTab(superLikeHref(mode));
    },
  };
}

// a tap on a push opens what it is about, also when it started the app: the meetup, the chat, the post, the course,
// the profile of whoever did it, the decks or the rewards for a reminder, or the student verification; one that is also in the notification list leaves it.
export function useNotificationTaps(sessionToken: string | undefined) {
  const queryClient = useQueryClient();
  const response = useLastNotificationResponse();
  // no segments: the splash route, which replaces itself with the feed when its intro ends and
  // would replace a chat opened before that; the tap waits for it and opens on top of the feed
  const isPastSplash = useSegments().length > 0;
  const { deleteNotification } = useDeleteMyNotification();
  const { openCampaign } = useOpenCampaign();
  const { openSuperLike } = useOpenSuperLike();

  useEffect(() => {
    if (
      !sessionToken ||
      !isPastSplash ||
      !response ||
      response.actionIdentifier !== DEFAULT_ACTION_IDENTIFIER
    )
      return;
    clearLastNotificationResponse();
    const {
      conversationId,
      meetupId,
      postId,
      courseId,
      professorId,
      dormId,
      userId,
      notificationId,
      event,
      mode,
      campaignId,
      link,
    } = response.notification.request.content.data ?? {};
    if (typeof notificationId === "string") deleteNotification(notificationId);
    // these name their sender too, so they go before the profile
    if (typeof campaignId === "string") {
      openCampaign(campaignId, link);
    } else if (event === "gift") {
      router.push(SHOP_HREF);
    } else if (event === "super_like") {
      openSuperLike(mode);
    } else if (event === "nudge") {
      router.push("/students");
    } else if (event === "likes_waiting") {
      // whoever liked the student is in the decks
      openTab("/(tabs)/meet/people");
    } else if (event === "meetups_nearby") {
      openTab("/(tabs)/meet/map");
    } else if (
      event === "quests_waiting" ||
      event === "weekly_digest" ||
      event === "coin_gift"
    ) {
      router.push("/rewards");
    } else if (typeof meetupId === "string") {
      openMeetup(meetupId, event === "meetup_accepted");
    } else if (typeof conversationId === "string") {
      openConversation(conversationId);
    } else if (typeof postId === "string") {
      router.push({ pathname: "/post/[id]", params: { id: postId } });
    } else if (typeof courseId === "string") {
      router.push({ pathname: "/course/[id]", params: { id: courseId } });
    } else if (typeof professorId === "string") {
      router.push({ pathname: "/professor/[id]", params: { id: professorId } });
    } else if (typeof dormId === "string") {
      router.push({ pathname: "/dorm/[id]", params: { id: dormId } });
    } else if (typeof userId === "string") {
      router.push({ pathname: "/student/[id]", params: { id: userId } });
    } else if (
      event === "verification_declined" ||
      event === "verification_approved"
    ) {
      // the verify screen shows the decision: the reason to try again, or that it is done
      refreshVerification(queryClient, event);
      router.push("/verify");
    }
  }, [
    sessionToken,
    isPastSplash,
    response,
    deleteNotification,
    openCampaign,
    openSuperLike,
    queryClient,
  ]);
}

// pushes show in the open app too, as a banner, except a message to the chat on screen
export function useForegroundNotifications() {
  const queryClient = useQueryClient();
  const pathname = usePathname();

  useEffect(() => {
    setNotificationHandler({
      handleNotification: async ({ request }) => {
        const { conversationId, event, meetupId } = request.content.data ?? {};
        refreshVerification(queryClient, event);
        // someone asked, was let in or left: an open map or card shows it at once
        if (meetupId) {
          queryClient.invalidateQueries({ queryKey: ["get", "/meetups"] });
          queryClient.invalidateQueries({ queryKey: ["get", "/meetups/{id}"] });
        }
        const show = pathname !== `/chat/${String(conversationId)}`;
        return {
          shouldShowBanner: show,
          shouldShowList: show,
          shouldPlaySound: show,
          shouldSetBadge: false,
        };
      },
    });
  }, [pathname, queryClient]);
}

// a moderator's decision: the profile's verified flag and the request refetch, so the verify card leaves at once
function refreshVerification(
  queryClient: ReturnType<typeof useQueryClient>,
  event: unknown,
) {
  if (event !== "verification_approved" && event !== "verification_declined")
    return;
  queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
  queryClient.invalidateQueries({ queryKey: ["verification", "me"] });
}
