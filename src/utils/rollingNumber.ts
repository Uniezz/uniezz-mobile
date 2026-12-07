import { FadeIn, FadeInUp, FadeOut, FadeOutUp } from "react-native-reanimated";

// UIRollingNumber: a changed digit swaps in one step, the old one rising out as the new one rises in,
// so 5 to 3 never flashes a 4
export const DIGIT_ENTER = FadeInUp.duration(280);
export const DIGIT_EXIT = FadeOutUp.duration(220);
// StudyRating: the first average, or the student's first star, fades in as "No ratings" fades out
export const RATING_APPEAR = FadeIn.duration(220);
export const RATING_DISAPPEAR = FadeOut.duration(120);

// how long the star beside an average fades when you rate or clear it
export const RATING_STAR_FADE = "180ms";
