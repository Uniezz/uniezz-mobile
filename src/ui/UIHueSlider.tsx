import Slider from "@react-native-community/slider";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { HUE_TRACK, MAX_HUE } from "@/utils";

// the colour wheel under it is the track, so the slider draws none of its own
const ClearSlider = withUnistyles(Slider, (theme) => ({
  thumbTintColor: theme.colors.white,
  minimumTrackTintColor: "transparent",
  maximumTrackTintColor: "transparent",
}));

type UIHueSliderProps = {
  hue: number;
  onChange: (hue: number) => void;
  onSlidingStart?: (hue: number) => void;
  onSlidingComplete?: (hue: number) => void;
  accessibilityLabel: string;
};

// picks a colour by its hue, over the whole colour wheel
export const UIHueSlider = ({
  hue,
  onChange,
  onSlidingStart,
  onSlidingComplete,
  accessibilityLabel,
}: UIHueSliderProps) => (
  <View style={styles.slider}>
    <View style={styles.track} />
    <ClearSlider
      accessibilityLabel={accessibilityLabel}
      minimumValue={0}
      maximumValue={MAX_HUE}
      step={1}
      value={hue}
      onValueChange={onChange}
      onSlidingStart={onSlidingStart}
      onSlidingComplete={onSlidingComplete}
    />
  </View>
);

const styles = StyleSheet.create((theme) => ({
  slider: {
    height: theme.vs(40),
    justifyContent: "center",
  },
  track: {
    position: "absolute",
    left: 0,
    right: 0,
    height: theme.vs(14),
    borderRadius: theme.vs(7),
    experimental_backgroundImage: HUE_TRACK,
  },
}));
