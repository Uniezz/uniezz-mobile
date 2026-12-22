import { Image } from "expo-image";
import { StyleSheet } from "react-native-unistyles";
import { SPLASH_NATIVE_IMAGE_WIDTH } from "@/utils";

type SplashLogoProps = {
  onDisplay?: () => void;
};

// draws the same png at the same size as the native splash, so the handoff is pixel-identical
export const SplashLogo = ({ onDisplay }: SplashLogoProps) => (
  <Image
    source={require("../../../assets/images/splash-screen.png")}
    style={styles.canvas}
    onDisplay={onDisplay}
    accessibilityRole="image"
    accessibilityLabel="uniezz"
  />
);

const styles = StyleSheet.create({
  canvas: {
    width: SPLASH_NATIVE_IMAGE_WIDTH,
    height: SPLASH_NATIVE_IMAGE_WIDTH,
  },
});
