import { FadeIn } from "react-native-reanimated";

// the discover card's swipe, as on Tinder: how far or fast a release throws the card, how much it
// tilts on the way and how long it flies off, while the card under it uncovers
export const DISCOVER_SWIPE = {
  /** of the screen's width */
  distance: 0.3,
  /** points a second */
  velocity: 800,
  /** degrees at a screen's width of travel */
  rotation: 12,
  flyMs: 220,
  /** the first card's nudge, left then right, showing a new student that it swipes */
  hintX: 70,
  hintDelayMs: 700,
} as const;

// the discover card's swipe ring: its box, arc width and arc length, which the drag uncovers
export const SWIPE_RING = (() => {
  const size = 58;
  const stroke = 4;
  const radius = (size - stroke) / 2;
  return { size, stroke, radius, circumference: 2 * Math.PI * radius };
})();

// a discover card fades in when the deck first shows it
export const DISCOVER_CARD_REVEAL = FadeIn.duration(260);
