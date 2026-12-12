import { Stack } from "expo-router";
import { stackHostNativeProps, stackScreenOptions } from "@/utils";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={stackScreenOptions}
      unstable_nativeProps={stackHostNativeProps}
    >
      <Stack.Screen name="index" />
      {/* a double tap on a sign-in button opens the university list once */}
      <Stack.Screen name="university" dangerouslySingular />
      {/* a double tap on Continue opens the code screen once */}
      <Stack.Screen name="otp" dangerouslySingular />
    </Stack>
  );
}
