import type { paths } from "@/@types/schema";
import {
  CANDIDATE_CODES,
  CANDIDATE_ERRORS,
  CONNECTION_PREFERENCES_CODES,
  CONNECTION_PREFERENCES_ERRORS,
} from "./connections";
import {
  CHAT_CONVERSATION_ME_CODES,
  CHAT_DIRECT_ERRORS,
  CHAT_REQUEST_ERRORS,
  CHAT_SEARCH_CODES,
  CHAT_SEARCH_ERRORS,
  CHAT_SEND_CODES,
} from "./chatErrors";
import { FAQ_PROPOSAL_ERRORS } from "./faq";
import { MEETUP_CODES } from "./meetupErrors";
import { PROFILE_UPDATE_CODES } from "./username";
import { OTP_REQUEST_ERRORS, OTP_VERIFY_ERRORS } from "./otp";
import { REDEEM_INVITE_CODES } from "./invites";
import { GIFT_CODES } from "./shop";
import { REPORT_ERRORS } from "./report";
import { COURSE_CREATE_CODES, STUDY_CREATE_ERRORS } from "./study";
import {
  LINK_ACCOUNT_CODES,
  SOCIAL_LOGIN_CODES,
  VERIFICATION_REQUEST_ERRORS,
  VERIFY_CODES,
  VERIFY_EMAIL_ERRORS,
} from "./verification";

type EndpointErrors = {
  statuses: Record<number, string>;
  /** backend error codes, checked before `statuses` when one status covers several errors */
  codes?: Record<string, string>;
  // used for unmapped statuses and for network failures
  fallback?: string;
};

// the codes of everything that costs coins, whichever endpoint sells it
export const PURCHASE_ERRORS: Record<string, string> = {
  not_enough_coins: "rewards.notEnoughCoins",
  price_changed: "rewards.priceChanged",
};

// keys are checked against the schema; lookups take the middleware's plain string path
export const ENDPOINT_ERRORS: Partial<Record<string, EndpointErrors>> = {
  "/auth/otp/request": {
    statuses: OTP_REQUEST_ERRORS,
    fallback: "otp.sendFailed",
  },
  "/auth/otp/verify": {
    statuses: OTP_VERIFY_ERRORS,
    fallback: "otp.verifyFailed",
  },
  "/auth/invites/redeem": { statuses: {}, codes: REDEEM_INVITE_CODES },
  "/profile/me": { statuses: {}, codes: PROFILE_UPDATE_CODES },
  "/profile/programmes": { statuses: { 409: "app.programmeExists" } },
  "/profile/programmes/{id}": { statuses: { 409: "app.programmeExists" } },
  "/auth/google": {
    statuses: {},
    codes: SOCIAL_LOGIN_CODES,
    fallback: "auth.signInError",
  },
  "/auth/apple": {
    statuses: {},
    codes: SOCIAL_LOGIN_CODES,
    fallback: "auth.signInError",
  },
  "/auth/me/otp": {
    statuses: VERIFY_EMAIL_ERRORS,
    codes: VERIFY_CODES,
    fallback: "otp.verifyFailed",
  },
  "/auth/me/usos": { statuses: {}, fallback: "verify.failed" },
  "/auth/me/usos/confirm": {
    statuses: {},
    codes: VERIFY_CODES,
    fallback: "verify.failed",
  },
  "/auth/me/google": { statuses: {}, codes: LINK_ACCOUNT_CODES },
  "/auth/me/apple": { statuses: {}, codes: LINK_ACCOUNT_CODES },
  "/moderation/verifications": {
    statuses: VERIFICATION_REQUEST_ERRORS,
    fallback: "verify.failed",
  },
  "/reports": { statuses: REPORT_ERRORS },
  "/chat/conversations/direct": { statuses: CHAT_DIRECT_ERRORS },
  "/chat/requests": { statuses: CHAT_REQUEST_ERRORS, codes: CHAT_SEND_CODES },
  "/chat/conversations/{id}/me": {
    statuses: {},
    codes: CHAT_CONVERSATION_ME_CODES,
  },
  "/chat/conversations/{id}/messages": { statuses: {}, codes: CHAT_SEND_CODES },
  "/chat/conversations/{id}/messages/search": {
    statuses: CHAT_SEARCH_ERRORS,
    codes: CHAT_SEARCH_CODES,
  },
  "/connections/candidates/{id}": {
    statuses: CANDIDATE_ERRORS,
    codes: CANDIDATE_CODES,
  },
  "/rewards/me/items/{id}": { statuses: { 404: "rewards.itemGone" } },
  "/profiles/{id}/gifts/{itemId}": {
    statuses: { 404: "rewards.itemGone" },
    codes: GIFT_CODES,
  },
  "/connections/me": {
    statuses: CONNECTION_PREFERENCES_ERRORS,
    codes: CONNECTION_PREFERENCES_CODES,
  },
  "/study/courses": {
    statuses: STUDY_CREATE_ERRORS,
    codes: COURSE_CREATE_CODES,
  },
  "/study/courses/{id}/comments": { statuses: STUDY_CREATE_ERRORS },
  "/study/courses/{id}/files": { statuses: STUDY_CREATE_ERRORS },
  "/meetups": { statuses: {}, codes: MEETUP_CODES },
  "/meetups/{id}/participation": {
    statuses: {},
    codes: {
      ...MEETUP_CODES,
      meetup_full: "meetups.lastPlaceTaken",
      rate_limited: "meetups.requestsLimited",
    },
  },
  "/meetups/{id}/participants/{userId}": {
    statuses: {},
    codes: MEETUP_CODES,
  },
  "/meetups/{id}/requests/{userId}": { statuses: {}, codes: MEETUP_CODES },
  "/faq/proposals": {
    statuses: FAQ_PROPOSAL_ERRORS,
    fallback: "faq.proposalFailed",
  },
} satisfies Partial<Record<keyof paths, EndpointErrors>>;
