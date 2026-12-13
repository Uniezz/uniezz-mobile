import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { StyleSheet } from "react-native-unistyles";
import { useSession } from "@/contexts";
import { UIPage } from "@/ui";
import { SplashLogo } from "@/components/splash";
import {
  SPLASH_ANDROID_LOGO_SCALE,
  SPLASH_LAND_MS,
  SPLASH_SHINE_END_MS,
} from "@/utils";

export default function LoadingScreen() {
  const router = useRouter();
  const { session, isLoading } = useSession();
  const [isIntroDone, setIsIntroDone] = useState(false);
  const land = useSharedValue(0);

  useEffect(() => {
    land.value = withDelay(
      SPLASH_SHINE_END_MS,
      withTiming(
        1,
        { duration: SPLASH_LAND_MS, easing: Easing.inOut(Easing.cubic) },
        (finished) => {
          if (finished) scheduleOnRN(setIsIntroDone, true);
        },
      ),
    );
  }, [land]);

  useEffect(() => {
    if (!isLoading && isIntroDone) {
      // onboarding sends a student who finished or skipped it straight on to the feed, so one closed
      // halfway through opens on it again
      router.replace(session ? "/onboarding" : "/(auth)");
    }
  }, [isIntroDone, isLoading, router, session]);

  // starts as the native splash image (screen-centered) and fades out in place
  // on Android the native U is smaller (SPLASH_ANDROID_LOGO_SCALE), so it is drawn at that size
  const startScale = Platform.OS === "android" ? SPLASH_ANDROID_LOGO_SCALE : 1;
  const logoStyle = useAnimatedStyle(() => ({
    opacity: 1 - land.value,
    transform: [{ scale: startScale }],
  }));

  return (
    <UIPage>
      <Animated.View style={[styles.logo, logoStyle]}>
        <SplashLogo onDisplay={SplashScreen.hide} />
      </Animated.View>
    </UIPage>
  );
}

const styles = StyleSheet.create({
  logo: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
