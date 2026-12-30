import { useQueryClient } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { requestReviewOnce } from "@/store";
import {
  isLiveChat,
  screenIdParam,
  stackHostNativeProps,
  stackScreenOptions,
} from "@/utils";

export default function ChatLayout() {
  const queryClient = useQueryClient();
  // closing a chat where both sides wrote today asks for the store rating, once
  const chatListeners = ({
    route,
  }: {
    route: { params?: { id?: string } };
  }) => ({
    beforeRemove: () => {
      if (isLiveChat(queryClient, route.params?.id ?? "")) requestReviewOnce();
    },
  });

  return (
    <Stack
      screenOptions={stackScreenOptions}
      unstable_nativeProps={stackHostNativeProps}
    >
      <Stack.Screen
        name="[id]"
        dangerouslySingular={screenIdParam}
        listeners={chatListeners}
      />
      <Stack.Screen name="new" />
      <Stack.Screen name="group/[id]" dangerouslySingular={screenIdParam} />
    </Stack>
  );
}
