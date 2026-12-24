// a file, not the @/api barrel: api/client imports utils back, so the barrel cycles
import { ApiRequestError } from "@/api/client";
import i18n from "@/internationalization";

// the localized message key for a failed request: the endpoint's own key when it has a translation, else `fallback`
export const apiErrorKey = (error: unknown, fallback = "apiState.error") =>
  error instanceof ApiRequestError &&
  error.translationKey &&
  i18n.exists(error.translationKey)
    ? error.translationKey
    : fallback;

// the request never reached the API
export const isOfflineError = (error: unknown) =>
  error instanceof ApiRequestError && error.status === undefined;
