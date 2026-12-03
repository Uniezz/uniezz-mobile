import { ms, mvs, s, vs } from "./scale";

export const fonts = {
  Geist: "Geist",
};

// v2 palette from docs/design/uniezz-web-app.pen: name + opacity step (white10 = white at 10%)
const colors = {
  white: "rgb(255, 255, 255)",
  white80: "rgba(255, 255, 255, 0.8)",
  white60: "rgba(255, 255, 255, 0.6)",
  white40: "rgba(255, 255, 255, 0.4)",
  white20: "rgba(255, 255, 255, 0.2)",
  white10: "rgba(255, 255, 255, 0.1)",
  white12: "rgba(255, 255, 255, 0.12)",
  white14: "rgba(255, 255, 255, 0.14)",
  white3: "rgba(255, 255, 255, 0.03)",
  white5: "rgba(255, 255, 255, 0.05)",
  white8: "rgba(255, 255, 255, 0.08)",
  white0: "rgba(255, 255, 255, 0)",
  // white at 50% over the ink page, opaque: a disabled white button that content scrolls under
  whiteDisabled: "rgb(134, 134, 137)",
  // blue20 and amber10 over the ink page, opaque: swipe blocks that slide over one another
  blueOnInk: "rgb(28, 35, 67)",
  amberOnInk: "rgb(36, 31, 26)",
  ink: "rgb(12, 13, 20)",
  ink90: "rgba(12, 13, 20, 0.9)",
  ink70: "rgba(12, 13, 20, 0.7)",
  ink40: "rgba(12, 13, 20, 0.4)",
  ink50: "rgba(12, 13, 20, 0.5)",
  ink0: "rgba(12, 13, 20, 0)",
  surface: "rgb(22, 24, 34)",
  surface85: "rgba(22, 24, 34, 0.85)",
  surface60: "rgba(22, 24, 34, 0.6)",
  surface0: "rgba(22, 24, 34, 0)",
  black50: "rgba(0, 0, 0, 0.5)",
  blue: "rgb(91, 124, 255)",
  // the web's pink, for the female sign beside a gender
  pink: "rgb(255, 111, 174)",
  blue40: "rgba(91, 124, 255, 0.4)",
  blue20: "rgba(91, 124, 255, 0.2)",
  blue0: "rgba(91, 124, 255, 0)",
  sky: "rgb(169, 186, 255)",
  sky15: "rgba(169, 186, 255, 0.15)",
  sky5: "rgba(169, 186, 255, 0.05)",
  iconMuted: "#A8AEBE",
  violetDark: "rgb(76, 29, 149)",
  violet20: "rgba(139, 92, 246, 0.2)",
  violet0: "rgba(139, 92, 246, 0)",
  amber: "rgb(255, 194, 77)",
  amber30: "rgba(255, 194, 77, 0.3)",
  amber10: "rgba(255, 194, 77, 0.1)",
  green: "rgb(61, 214, 140)",
  green15: "rgba(61, 214, 140, 0.15)",
  green30: "rgba(61, 214, 140, 0.3)",
  red: "rgb(229, 72, 77)",
  accent: "rgb(109, 91, 245)",
  brand: "rgb(45, 65, 149)",
  ember: "rgb(240, 112, 58)",
  teal: "rgb(18, 165, 148)",
};

export const darkTheme = {
  themeName: "dark",
  fonts,
  colors,
  s,
  vs,
  ms,
  mvs,
};

// the v2 design is dark-only; light stays registered so the stored theme name keeps resolving
export const lightTheme = {
  ...darkTheme,
  themeName: "light",
};
