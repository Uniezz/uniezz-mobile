// kept apart from ./meetups, which loads native map types and the chat helpers
// the meetups API's error codes, whichever of its endpoints answers
export const MEETUP_CODES: Record<string, string> = {
  adults_only: "meetups.adults",
  too_many_meetups: "meetups.tooMany",
  meetup_full: "meetups.full",
  meetup_closed: "meetups.closed",
  request_refused: "meetups.refused",
  author_cannot_leave: "meetups.authorCannotLeave",
  content_not_allowed: "apiState.contentNotAllowed",
  rate_limited: "meetups.rateLimited",
};
