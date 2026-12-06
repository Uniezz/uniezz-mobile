import Svg, { Path } from "react-native-svg";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { UIText } from "@/ui";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SPLASH_LOGO_BOX as BOX, SPLASH_LOGO_PATH } from "@/utils";

const logoEntering = FadeInDown.duration(380);

const LogoPath = withUnistyles(Path, (theme) => ({ fill: theme.colors.white }));

// the logo as one word, like the web's: the icon's "u" followed by "niezz"
export const AuthLogo = () => {
  return (
    <Animated.View
      entering={logoEntering}
      style={styles.row}
      accessible
      accessibilityLabel="uniezz"
    >
      <Svg
        style={styles.u}
        viewBox={`${BOX.x} ${BOX.y} ${BOX.width} ${BOX.height}`}
      >
        <LogoPath d={SPLASH_LOGO_PATH} />
      </Svg>
      <UIText weight="semibold" size="lg" style={styles.word}>
        niezz
      </UIText>
    </Animated.View>
  );
};

// the web's LandingWordmark numbers: a 0.84em "u", 0.04em before the "n", 0.03em below the baseline;
// lifted from the text box's bottom by Geist's descent (0.295em, hhea) to reach that baseline
const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  u: {
    height: theme.vs(21) * 0.84,
    width: ((theme.vs(21) * 0.84) / BOX.height) * BOX.width,
    marginRight: theme.vs(21) * 0.04,
    marginBottom: theme.vs(21) * (0.295 - 0.03),
  },
  word: {
    letterSpacing: theme.vs(21) * -0.025,
  },
}));
