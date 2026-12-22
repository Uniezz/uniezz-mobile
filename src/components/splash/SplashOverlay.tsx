import { Platform, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { EaseView, type TransitionEndEvent } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import {
  SPLASH_ANDROID_LOGO_SCALE,
  SPLASH_EXIT_TRANSITION,
  SPLASH_ZOOM,
} from "@/utils";
import { SplashLogo } from "./SplashLogo";

type SplashOverlayProps = {
  isLeaving: boolean;
  onLogoShown: (isShown: boolean) => void;
  onLeft: (isLeft: boolean) => void;
};

// the native splash, carried on over the app as it starts, as in X's app. Once the first screen is ready the logo
// grows towards the student and fades with the background, showing that screen. Ease hands the exit to Core
// Animation and the Android animator, so it stays smooth while the first screen mounts; the logo and the background
// are separate layers, as a fading parent of both was redrawn off screen on every frame
export const SplashOverlay = ({
  isLeaving,
  onLogoShown,
  onLeft,
}: SplashOverlayProps) => {
  const handleLogoDisplay = () => {
    SplashScreen.hide();
    onLogoShown(true);
  };
  const handleExitEnd = ({ finished }: TransitionEndEvent) => {
    if (finished && isLeaving) {
      onLeft(true);
    }
  };
  // on Android the native U is smaller (SPLASH_ANDROID_LOGO_SCALE), so it is drawn at that size
  const startScale = Platform.OS === "android" ? SPLASH_ANDROID_LOGO_SCALE : 1;

  return (
    <View style={styles.page} pointerEvents={isLeaving ? "none" : "auto"}>
      <EaseView
        animate={{ opacity: isLeaving ? 0 : 1 }}
        transition={SPLASH_EXIT_TRANSITION}
        onTransitionEnd={handleExitEnd}
        style={styles.background}
      />
      <EaseView
        animate={{
          opacity: isLeaving ? 0 : 1,
          scale: isLeaving ? startScale * SPLASH_ZOOM : startScale,
        }}
        transition={SPLASH_EXIT_TRANSITION}
      >
        <SplashLogo onDisplay={handleLogoDisplay} />
      </EaseView>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  page: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.ink,
  },
}));
