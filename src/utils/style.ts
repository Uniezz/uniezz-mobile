import type { StudentStyle } from "@/@types";

// a student who bought nothing
export const NO_STYLE: StudentStyle = {
  nameHue: null,
  messageHue: null,
  badge: null,
  frame: null,
};

// a bought hue (0-359) as a name's colour: one lightness for all, so every hue reads on the dark page
export const nameColor = (style: StudentStyle | null | undefined) =>
  typeof style?.nameHue === "number"
    ? { color: `hsl(${style.nameHue}, 85%, 70%)` }
    : undefined;

// a post's bought border
export const postFrameColor = (hue: number) => `hsl(${hue}, 55%, 45%)`;

// a student's bought message colour: dark enough for white text on every hue
export const chatBubbleColor = (hue: number) => `hsl(${hue}, 60%, 30%)`;

// the last hue the API takes; 360 is 0 again
export const MAX_HUE = 359;

// UIHueSlider's track: the whole colour wheel, left to right
export const HUE_TRACK = `linear-gradient(to right, ${[
  0, 60, 120, 180, 240, 300, 359,
]
  .map((hue) => `hsl(${hue}, 85%, 60%)`)
  .join(", ")})`;
