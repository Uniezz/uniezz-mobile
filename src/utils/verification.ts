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
