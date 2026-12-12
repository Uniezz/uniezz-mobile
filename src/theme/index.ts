import { ms, mvs, s, vs } from "./scale";

export const fonts = {
  Geist: "Geist",
};

// the web's #0f0612 palette: ink #0f0612, surface #1b1120, purple #a855f7, lavender #d8b4fe; name + opacity step (white10 = white at 10%)
const colors = {
  white: "rgb(255, 255, 255)",
  white80: "rgba(255, 255, 255, 0.8)",
  white60: "rgba(255, 255, 255, 0.6)",
  white40: "rgba(255, 255, 255, 0.4)",
  // the drawn student ID's text lines: bright, back side and faint
  white55: "rgba(255, 255, 255, 0.55)",
  white35: "rgba(255, 255, 255, 0.35)",
  white25: "rgba(255, 255, 255, 0.25)",
  // the light line along the top edge of glass without a blur (the Android tab bar)
  white28: "rgba(255, 255, 255, 0.28)",
  white20: "rgba(255, 255, 255, 0.2)",
  white10: "rgba(255, 255, 255, 0.1)",
  white12: "rgba(255, 255, 255, 0.12)",
  white14: "rgba(255, 255, 255, 0.14)",
  white3: "rgba(255, 255, 255, 0.03)",
  white5: "rgba(255, 255, 255, 0.05)",
  white8: "rgba(255, 255, 255, 0.08)",
  white0: "rgba(255, 255, 255, 0)",
  // white at 50% over the ink page, opaque: a disabled white button that content scrolls under
  whiteDisabled: "rgb(135, 131, 137)",
  // purple20 and amber10 over the ink page, opaque: swipe blocks that slide over one another
  purpleOnInk: "rgb(46, 22, 64)",
  amberOnInk: "rgb(39, 25, 24)",
  ink: "rgb(15, 6, 18)",
  ink90: "rgba(15, 6, 18, 0.9)",
  ink70: "rgba(15, 6, 18, 0.7)",
  ink40: "rgba(15, 6, 18, 0.4)",
  ink50: "rgba(15, 6, 18, 0.5)",
  ink0: "rgba(15, 6, 18, 0)",
  surface: "rgb(27, 17, 32)",
  surface85: "rgba(27, 17, 32, 0.85)",
  // the Android tab bar: the feed shows through a little, with no blur
  surface82: "rgba(27, 17, 32, 0.82)",
  surface60: "rgba(27, 17, 32, 0.6)",
  surface0: "rgba(27, 17, 32, 0)",
  black50: "rgba(0, 0, 0, 0.5)",
  black45: "rgba(0, 0, 0, 0.45)",
  purple: "rgb(168, 85, 247)",
  // the student's own chat bubble: white text on purple reads at about 4:1, on this at about 7:1
  purpleDeep: "rgb(126, 34, 206)",
  // the web's pink, for the female sign beside a gender
  pink: "rgb(255, 111, 174)",
  purple40: "rgba(168, 85, 247, 0.4)",
  purple80: "rgba(168, 85, 247, 0.8)",
  purple20: "rgba(168, 85, 247, 0.2)",
  purple0: "rgba(168, 85, 247, 0)",
  lavender: "rgb(216, 180, 254)",
  // the drawn student ID (StudentIdCard): its rim and the photo's silhouette
  lavender25: "rgba(216, 180, 254, 0.25)",
  lavender55: "rgba(216, 180, 254, 0.55)",
  lavender15: "rgba(216, 180, 254, 0.15)",
  lavender5: "rgba(216, 180, 254, 0.05)",
  iconMuted: "#A8AEBE",
  violetDark: "rgb(76, 29, 149)",
  amber: "rgb(255, 194, 77)",
  // the darker end of the drawn student ID's chip
  amberDeep: "rgb(200, 144, 42)",
  amber30: "rgba(255, 194, 77, 0.3)",
  amber10: "rgba(255, 194, 77, 0.1)",
  green: "rgb(61, 214, 140)",
  green15: "rgba(61, 214, 140, 0.15)",
  green30: "rgba(61, 214, 140, 0.3)",
  red: "rgb(229, 72, 77)",
  // a course's difficulty bar: warm, apart from the amber of ratings
  ember: "rgb(240, 112, 58)",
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
