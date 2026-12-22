import { FadeIn } from "react-native-reanimated";
import type { CandidateAction } from "@/@types";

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
  /** a superlike has no finger: the card slides to the threshold by itself, filling the ring, then flies off */
  superLikeMs: 400,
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

// what the ring shows for each throw
export const SWIPE_RING_LOOK = {
  like: { icon: "heart-filled", color: "green" },
  superLike: { icon: "star-filled", color: "amber" },
  pass: { icon: "x", color: "red" },
} as const satisfies Record<
  CandidateAction,
  { icon: string; color: "green" | "amber" | "red" }
>;

// a discover card fades in when the deck first shows it
export const DISCOVER_CARD_REVEAL = FadeIn.duration(260);
