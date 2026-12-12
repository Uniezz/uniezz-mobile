import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { withUnistyles } from "react-native-unistyles";
import type { DrawnIconShape } from "@/@types";
import { vs } from "@/theme/scale";
import { DRAWN_ICON_PATH_STAGGER_MS, drawIconAnimation } from "@/utils";

const AnimatedPath = Animated.createAnimatedComponent(Path);

type DrawnIconProps = {
  icon: DrawnIconShape;
  // a path without its own color, as the university cap and Apple's logo
  color?: string;
  // so the icons on one screen draw one after another
  delayMs?: number;
};

// a login button's icon tracing its own lines, then filling in, on a loop (Reanimated CSS keyframes
// on the paths' stroke offset, on the UI thread)
const DrawnIconBase = ({ icon, color, delayMs = 0 }: DrawnIconProps) => (
  <Svg
    width={vs(icon.width)}
    height={vs(icon.height)}
    viewBox={icon.viewBox}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
  >
    {icon.paths.map(
      (
        { d, length, color: pathColor = color, filled = icon.filled },
        index,
      ) => (
        <AnimatedPath
          key={d}
          d={d}
          fill={filled ? pathColor : "none"}
          stroke={pathColor}
          strokeWidth={icon.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={[length, length]}
          animatedProps={drawIconAnimation(
            length,
            delayMs + index * DRAWN_ICON_PATH_STAGGER_MS,
          )}
        />
      ),
    )}
  </Svg>
);

export const DrawnIcon = withUnistyles(DrawnIconBase);
