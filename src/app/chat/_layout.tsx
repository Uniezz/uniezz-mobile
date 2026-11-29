import { Stack } from "expo-router";
import {
  screenIdParam,
  stackHostNativeProps,
  stackScreenOptions,
} from "@/utils";

export default function ChatLayout() {
  return (
    <Stack
      screenOptions={stackScreenOptions}
      unstable_nativeProps={stackHostNativeProps}
    >
      <Stack.Screen name="[id]" dangerouslySingular={screenIdParam} />
      <Stack.Screen name="new" />
      <Stack.Screen name="group/[id]" dangerouslySingular={screenIdParam} />
    </Stack>
  );
}
