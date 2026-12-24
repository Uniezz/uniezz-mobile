import type { ComponentProps, ReactNode } from "react";
import type { Icon } from "@/ui";
import type { PickedImage } from "./media";
import type { components } from "./schema";

export type MessageFormValues = { text: string; photos: PickedImage[] };
// what the composer of one chat holds while the student is away from it, and what a failed send puts back
export type ChatDraft = MessageFormValues & { replyTo?: ApiChatMessage };
export type CreateGroupFormValues = { groupName: string; members: string[] };
// group settings: the owner edits the name and the description together
export type GroupSettingsFormValues = {
  groupName: string;
  description: string;
};
export type UpdateChatGroupInput =
  components["schemas"]["UpdateChatConversationInputBody"];
// "Send to chat": the chat picked to receive the card
export type ShareToChatFormValues = { conversationId: string };
// a message body split into plain text and links
export type ChatTextPart = { kind: "text" | "link"; value: string };
export type ApiChatLocation = NonNullable<ApiChatMessage["location"]>;
export type ChatEventAnswer = NonNullable<
  NonNullable<ApiChatMessage["event"]>["myAnswer"]
>;
export type EventFormValues = {
  title: string;
  startsAt: Date | null;
  place: string;
};
export type PollFormValues = {
  question: string;
  options: { text: string }[];
  multipleChoice: boolean;
  anonymous: boolean;
};

// the /chat API
export type ApiConversation = components["schemas"]["Conversation"];
export type ApiPresence = components["schemas"]["Presence"];
export type ApiChatUnread = components["schemas"]["GetChatUnreadOutputBody"];
export type ApiReplyPreview = components["schemas"]["ReplyPreview"];
export type ApiChatMessage = components["schemas"]["Message"];
export type ApiChatAttachment = components["schemas"]["Attachment"];
export type ApiLinkPreview = components["schemas"]["LinkPreview"];
export type ApiSharedCard = components["schemas"]["SharedCard"];
export type ApiSharedPost = components["schemas"]["SharedPost"];
export type ApiSharedCourse = components["schemas"]["SharedCourse"];
export type ApiSharedNotes = components["schemas"]["SharedNotes"];
export type ApiSharedProfile = components["schemas"]["SharedProfile"];
// an emoji under a message with how many reacted with it, and whether the viewer did
export type ApiChatReactionCount = components["schemas"]["ReactionCount"];
// who reacted to a message, and with what
export type ApiChatReaction = components["schemas"]["Reaction"];
// who chose an option of a public poll, and when
export type ApiChatPollVote = components["schemas"]["PollVote"];
// one option of a public poll with its latest voters, for the poll votes sheet's options
export type ApiChatPollOptionVoters = components["schemas"]["PollOptionVoters"];
// the emojis a student can react with
export type ChatReactionEmoji =
  components["schemas"]["ReactToChatMessageInputBody"]["emoji"];
// a post, course or notes shared into a chat
export type ChatCardInput = components["schemas"]["CardRequest"];
// a message that is not text: one of a card, a poll, an event, a location or a forwarded message
export type ChatContentInput = Pick<
  SendChatMessageInput,
  "card" | "poll" | "event" | "location" | "forwardOfId"
>;
export type ApiChatMember = components["schemas"]["Member"];
// the caller's own pin and mute of a conversation
export type UpdateMyChatConversationInput =
  components["schemas"]["UpdateMyChatConversationInputBody"];
export type ApiChatStudent = components["schemas"]["Student"];
export type CreateChatGroupInput = components["schemas"]["GroupRequest"];
export type ChatSettings = components["schemas"]["Settings"];
export type WhoCanMessage = ChatSettings["whoCanMessage"];
export type SendChatMessageInput =
  components["schemas"]["SendChatMessageInputBody"];

// a typing event, kept as it came while the student types
export type ChatTyping = {
  conversationId: string;
  userId: string;
  student: ApiChatStudent;
};

// GET /chat/stream frames; the schema types the stream only as a string, so these follow the backend's chat/event.go
export type ChatStreamEvent =
  | { event: "ready" }
  | {
      event: "message.created" | "message.updated";
      data: {
        conversationId: string;
        changeSeq: number;
        message: ApiChatMessage;
      };
    }
  | {
      event: "conversation.updated";
      data: { conversationId: string; changeSeq: number };
    }
  | { event: "conversation.removed"; data: { conversationId: string } }
  // only to the student put into a group automatically, e.g. their programme's
  | {
      event: "group.joined";
      data: { conversationId: string; name: string; scope: string };
    }
  // someone else is typing; it is never stored, and it lapses CHAT_TYPING_TTL after the last one
  | { event: "typing"; data: ChatTyping }
  | {
      event: "presence.updated";
      data: { userId: string; online: boolean; lastSeenAt?: string };
    }
  | {
      event: "read.updated";
      data: {
        conversationId: string;
        userId: string;
        lastReadSeq: number;
        unreadCount?: number;
      };
    }
  // a live location moved; members get it here, not as message.updated, and changeSeq stays
  | {
      event: "location.updated";
      data: {
        conversationId: string;
        messageId: string;
        lat: number;
        lng: number;
        accuracy?: number;
        heading?: number;
        updatedAt: string;
      };
    }
  | { event: "reconnect"; data: { afterMs: number } }
  | { event: "auth_expired" };

// the chat list row whose swipe shows Delete; `close` shuts it when another row opens or a row is tapped
export type ChatRowSwipe = { id: string; close: () => void };

// one row of the message menu: what it does, its label and icon; a destructive one is red
export type ChatMessageMenuAction = {
  id: string;
  title: string;
  icon: ComponentProps<typeof Icon>["name"];
  isDestructive?: boolean;
};

// the bubble the long press lifted, where it sits on screen, and what its menu offers
export type ChatMessageMenu = {
  messageId: string;
  frame: { x: number; y: number; width: number; height: number };
  preview: ReactNode;
  isMine: boolean;
  myEmoji?: string;
  actions: ChatMessageMenuAction[];
  onAction: (id: string) => void;
  onReact: (emoji: ChatReactionEmoji) => void;
};
