import {
  cubicBezier,
  type CSSAnimationProperties,
} from "react-native-reanimated";
import { vs } from "@/theme/scale";

// UITextReveal, as the web landing's (globals.css): text rises 14pt (40% of a 36pt line) out of a 12px
// blur and fades in over 900ms on this curve. iOS draws the blur only with RN's SwiftUI filters on
export const TEXT_REVEAL_ANIMATION = {
  animationName: {
    from: {
      opacity: 0,
      filter: [{ blur: 12 }],
      transform: [{ translateY: vs(14) }],
    },
  },
  animationDuration: "900ms",
  animationTimingFunction: cubicBezier(0.22, 1, 0.36, 1),
  animationFillMode: "both",
} satisfies CSSAnimationProperties;
