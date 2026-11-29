import { useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { ApiChatMessage } from "@/@types";
import { $api, updateChatLocation } from "@/api";
import {
  LIVE_LOCATION_WATCH,
  apiErrorKey,
  catchUpChatThread,
  isLiveChatLocation,
} from "@/utils";
import { useSendChatContent } from "./useChat";

// the device position in the API's shape: accuracy and heading only when the device knows them
const toChatPosition = ({ coords }: Location.LocationObject) => ({
  lat: coords.latitude,
  lng: coords.longitude,
  accuracy:
    coords.accuracy && coords.accuracy > 0
      ? Math.round(coords.accuracy)
      : undefined,
  heading:
    coords.heading && coords.heading >= 1
      ? Math.min(360, Math.round(coords.heading))
      : undefined,
});

// sends the student's position: a place now, or a live location that follows them for an hour. The
// permission is asked on the first send
export function useSendChatLocation(conversationId: string) {
  const { t } = useTranslation();
  const { mutateAsync: sendContent, isPending } = useSendChatContent();
  const sendLocation = async (live: boolean) => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) {
      toast.error(t("chat.locationDenied"));
      return;
    }
    try {
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { lat, lng } = toChatPosition(position);
      await sendContent({
        conversationId,
        content: { location: { lat, lng, live } },
      });
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  return { sendLocation, isPending };
}

// while the chat is open, the student's own live locations follow the device. Only in the foreground:
// leaving the chat or the app pauses them until the student is back or the hour is up
export function useLiveChatLocationUpdates(
  messages: ApiChatMessage[],
  myId: string | undefined,
) {
  const liveIds = messages
    .filter(
      ({ sender, location }) =>
        sender.id === myId && location && isLiveChatLocation(location),
    )
    .map(({ id }) => id)
    .join(",");

  useEffect(() => {
    if (!liveIds) return;
    let subscription: Location.LocationSubscription | undefined;
    let isActive = true;
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, ...LIVE_LOCATION_WATCH },
      (position) =>
        liveIds
          .split(",")
          .forEach((id) =>
            updateChatLocation(id, toChatPosition(position)).catch(
              () => undefined,
            ),
          ),
    )
      .then((created) => {
        if (isActive) subscription = created;
        else created.remove();
      })
      .catch(() => undefined);
    return () => {
      isActive = false;
      subscription?.remove();
    };
  }, [liveIds]);
}

// the sender ends their live location before the hour is up
export function useStopChatLocation(conversationId: string) {
  const queryClient = useQueryClient();
  return $api.useMutation("post", "/chat/messages/{id}/location/stop", {
    meta: { analyticsAction: "chat_location_stop" },
    onSuccess: () => catchUpChatThread(queryClient, conversationId),
  });
}
