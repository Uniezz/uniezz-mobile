import { Platform } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import {
  SPLASH_ANDROID_LOGO_SCALE,
  SPLASH_HOLD_MS,
  SPLASH_LAND_MS,
  SPLASH_ZOOM,
} from "@/utils";
import { SplashLogo } from "./SplashLogo";

type SplashOverlayProps = {
  onLogoShown: (isShown: boolean) => void;
};

// the native splash, carried on over the app as it starts, as in X's app. The root layout unmounts it once the
// first screen is ready, and Reanimated plays the exit: it grows towards the student and fades, showing that screen
export const SplashOverlay = ({ onLogoShown }: SplashOverlayProps) => {
  const handleLogoDisplay = () => {
    SplashScreen.hide();
    onLogoShown(true);
  };
  // on Android the native U is smaller (SPLASH_ANDROID_LOGO_SCALE), so it is drawn at that size
  const startScale = Platform.OS === "android" ? SPLASH_ANDROID_LOGO_SCALE : 1;
  const flyOff = () => {
    "worklet";
    const timing = {
      duration: SPLASH_LAND_MS,
      easing: Easing.in(Easing.cubic),
    };
    return {
      initialValues: { opacity: 1, transform: [{ scale: startScale }] },
      animations: {
        opacity: withDelay(SPLASH_HOLD_MS, withTiming(0, timing)),
        transform: [
          {
            scale: withDelay(
              SPLASH_HOLD_MS,
              withTiming(startScale * SPLASH_ZOOM, timing),
            ),
          },
        ],
      },
    };
  };

  return (
    <Animated.View
      exiting={flyOff}
      style={[styles.page, { transform: [{ scale: startScale }] }]}
    >
      <SplashLogo onDisplay={handleLogoDisplay} />
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink,
  },
}));
