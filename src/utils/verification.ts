import type { CSSAnimationProperties } from "react-native-reanimated";
// errors of the "Verify you are a student" flow and of Google/Apple sign-in, by backend code or status
export const VERIFY_EMAIL_ERRORS: Record<number, string> = {
  400: "validation.codeInvalid",
  401: "otp.codeExpired",
  422: "validation.codeInvalid",
};

export const VERIFY_CODES: Record<string, string> = {
  already_registered: "verify.alreadyRegistered",
  invalid_code: "verify.linkExpired",
};

export const VERIFICATION_REQUEST_ERRORS: Record<number, string> = {
  409: "verify.alreadyPending",
  429: "verify.tooManyRequests",
};

export const LINK_ACCOUNT_CODES: Record<string, string> = {
  identity_taken: "auth.identityTaken",
};

export const SOCIAL_LOGIN_CODES: Record<string, string> = {
  banned: "auth.banned",
};

// the moderator's reason for declining a student ID photo, shown with a retry
export const VERIFICATION_DECLINE_REASONS = {
  unreadable: "verify.reasonUnreadable",
  not_student_id: "verify.reasonNotStudentId",
  expired_document: "verify.reasonExpired",
  name_mismatch: "verify.reasonNameMismatch",
  not_reviewed: "verify.reasonNotReviewed",
  other: "verify.reasonOther",
} as const;

// how long the latest verification request stays fresh.
// shortcut: the moderator's push is not read (its data has no type to tell it yet), so an approval shows when
// the profile refetches (5 min stale); invalidate ["profile","me"] and ["verification","me"] on that push once it carries one
export const VERIFICATION_STALE_TIME = 60_000;
export const VERIFICATION_GC_TIME = 24 * 60 * 60_000;

// the verified tick's icon size beside a name: in rows, in larger rows and headers, on a profile
export const VERIFIED_TICK_SIZES = { sm: 14, md: 16, lg: 22 } as const;

// StudentIdCard: the drawn student ID's size, and the scanner line running down it and back
export const STUDENT_ID_CARD_SIZE = { width: 250, height: 158 };
export const STUDENT_ID_SCAN_ANIMATION = {
  animationName: {
    from: { top: "3%" },
    to: { top: "95%" },
  },
  animationDuration: "2.6s",
  animationIterationCount: "infinite",
  animationDirection: "alternate",
  animationTimingFunction: "ease-in-out",
} satisfies CSSAnimationProperties;

// StudentIdCamera: a student ID is an ID-1 card (85.6 × 53.98 mm); the frame spans the view less this margin
export const STUDENT_ID_ASPECT_RATIO = 85.6 / 53.98;
export const STUDENT_ID_FRAME_MARGIN = 24;

type Size = { width: number; height: number };

// the card frame, centred in the camera view
export const studentIdFrame = (view: Size) => {
  const width = view.width - 2 * STUDENT_ID_FRAME_MARGIN;
  const height = width / STUDENT_ID_ASPECT_RATIO;
  return {
    x: STUDENT_ID_FRAME_MARGIN,
    y: (view.height - height) / 2,
    width,
    height,
  };
};

// where the frame falls in the photo: the preview covers the view, so the view shows the photo's centre,
// scaled by the smaller of the two ratios
export const frameCropRect = (
  photo: Size,
  view: Size,
  frame: Size & { x: number; y: number },
) => {
  const scale = Math.min(photo.width / view.width, photo.height / view.height);
  const originX = (photo.width - view.width * scale) / 2 + frame.x * scale;
  const originY = (photo.height - view.height * scale) / 2 + frame.y * scale;
  return {
    originX: Math.max(0, Math.round(originX)),
    originY: Math.max(0, Math.round(originY)),
    width: Math.min(photo.width, Math.round(frame.width * scale)),
    height: Math.min(photo.height, Math.round(frame.height * scale)),
  };
};
