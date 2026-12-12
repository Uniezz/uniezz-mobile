import { Stack } from "expo-router";
import { stackHostNativeProps, stackScreenOptions } from "@/utils";

export default function VerifyLayout() {
  return (
    <Stack
      screenOptions={stackScreenOptions}
      unstable_nativeProps={stackHostNativeProps}
    >
      <Stack.Screen name="index" />
      {/* a double tap on Continue opens the code screen once */}
      <Stack.Screen name="otp" dangerouslySingular />
      <Stack.Screen name="photo" dangerouslySingular />
    </Stack>
  );
}
