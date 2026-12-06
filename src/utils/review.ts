// the actions (mutation analyticsAction names) after which the store rating is asked for once:
// a student's first post or first chat message
export const REVIEW_ACTIONS = new Set(["post_create", "chat_message_send"]);
