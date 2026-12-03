// kept apart from ./chat, which imports the API client that reads these maps
// until the recipient accepts, a message request holds one text message without links or photos
export const CHAT_SEND_CODES: Record<string, string> = {
  request_pending: "chat.requestPending",
  rate_limited: "chat.rateLimit",
};

// 404: the student takes no message requests from you, by their "who can message me" setting;
// a 409 from opening a direct chat means a request is needed, which useOpenDirectChat handles
export const CHAT_DIRECT_ERRORS: Record<number, string> = {
  404: "chat.cannotMessage",
};

export const CHAT_REQUEST_ERRORS: Record<number, string> = {
  404: "chat.cannotMessage",
  429: "chat.rateLimit",
};

// a search that takes the server over 2 seconds is refused as too broad
export const CHAT_SEARCH_CODES: Record<string, string> = {
  search_too_broad: "chat.searchBroad",
};

// at most 20 searches a minute
export const CHAT_SEARCH_ERRORS: Record<number, string> = {
  429: "chat.searchLimit",
};

// at most 3 pinned chats
export const CHAT_CONVERSATION_ME_CODES: Record<string, string> = {
  pin_limit_reached: "chat.pinLimit",
};
