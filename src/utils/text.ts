import type { CSSAnimationProperties } from "react-native-reanimated";

// a text's length as the server counts it: Unicode code points after trimming, so an emoji is one character
export const countChars = (text: string) => [...text.trim()].length;

// UICharCounter: a quiet counter (a composer's) shows only from this share of the limit
export const CHAR_COUNTER_QUIET_RATIO = 0.8;

// the native maxLength counts UTF-16 units, two per emoji; this many per allowed character never cuts a text early
export const NATIVE_MAX_LENGTH_FACTOR = 2;

// UICharCounter: a short shake when a text runs past its limit
export const CHAR_COUNTER_SHAKE_ANIMATION = {
  animationName: {
    "0%": { transform: [{ translateX: 0 }] },
    "20%": { transform: [{ translateX: -4 }] },
    "40%": { transform: [{ translateX: 4 }] },
    "60%": { transform: [{ translateX: -3 }] },
    "80%": { transform: [{ translateX: 3 }] },
    "100%": { transform: [{ translateX: 0 }] },
  },
  animationDuration: "400ms",
  animationTimingFunction: "ease-out",
} satisfies CSSAnimationProperties;
