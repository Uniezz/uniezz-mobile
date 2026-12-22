import type { Transition } from "react-native-ease";

// traced from assets/images/splash-screen.png (1024 px canvas); clips the shine
export const SPLASH_LOGO_PATH =
  "M296 271C282 271 273 280 273 300L270 550C270 680 370 778 512 778C654 778 754 680 754 550L751 300C751 280 742 271 728 271C721 271 715 274 709 279L626 343C608 357 601 372 601 395L599 545C599 600 560 640 512 640C464 640 425 600 425 545L423 395C423 372 416 357 398 343L315 279C309 274 303 271 296 271Z";
export const SPLASH_LOGO_BOX = { x: 270, y: 271, width: 484, height: 507 };

// the logo holds still this long after the native splash, then flies at the student and fades
export const SPLASH_HOLD_MS = 300;

export const SPLASH_LAND_MS = 300;
// how much bigger the logo grows while it fades, as in X's app
export const SPLASH_ZOOM = 8;
// the exit: after the hold the logo grows and fades with the background, eased in like a cubic
export const SPLASH_EXIT_TRANSITION: Transition = {
  type: "timing",
  duration: SPLASH_LAND_MS,
  delay: SPLASH_HOLD_MS,
  easing: [0.32, 0, 0.67, 0],
};
// Android 12+ masks the splash icon with a 192 dp circle, which cut the U's top corners at 390 dp;
// at 256 dp (android.imageWidth in app.json) they sit about 85 dp from the center, inside it
export const SPLASH_ANDROID_LOGO_SCALE = 256 / 390;
// must match expo-splash-screen imageWidth in app.json (the png is a 1024 px canvas)
export const SPLASH_NATIVE_IMAGE_WIDTH = 390;
