import type { Transition } from "react-native-ease";

// UISpinner: a full turn of the loader icon, over and over at an even speed
export const SPINNER_START = { rotate: 0 };
export const SPINNER_TURN = { rotate: 360 };
export const SPINNER_TRANSITION: Transition = {
  type: "timing",
  duration: 800,
  easing: "linear",
  loop: "repeat",
};
// UISpinner: the icon size in design points, the size of the small native spinner it replaced
export const SPINNER_SIZE = 20;
