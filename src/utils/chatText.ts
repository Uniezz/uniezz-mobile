import type { ChatTextPart } from "@/@types";

// a sentence's closing mark after a link is not part of it
const LINK_END = /[.,!?:;)\]'"]+$/;
const LINK = /https?:\/\/[^\s<]+/gu;
// how long a link's label in a bubble may be before it ends in "…"
export const CHAT_LINK_LABEL_LENGTH = 40;

// splits a message into plain text and http(s) links, as the web does
export function splitChatText(body: string): ChatTextPart[] {
  const parts: ChatTextPart[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const last = parts.at(-1);
    if (last?.kind === "text") last.value += value;
    else parts.push({ kind: "text", value });
  };
  let index = 0;
  for (const match of body.matchAll(LINK)) {
    pushText(body.slice(index, match.index));
    const [value] = match;
    const link = value.replace(LINK_END, "");
    parts.push({ kind: "link", value: link });
    pushText(value.slice(link.length));
    index = match.index + value.length;
  }
  pushText(body.slice(index));
  return parts;
}

// a link as a bubble shows it: the host and path, without the scheme, "www.", query or fragment, cut
// with "…" so a long one does not fill the bubble; a tap still opens the whole link
export function chatLinkLabel(link: string) {
  const label = link
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "");
  return label.length > CHAT_LINK_LABEL_LENGTH
    ? `${label.slice(0, CHAT_LINK_LABEL_LENGTH - 1)}…`
    : label;
}
