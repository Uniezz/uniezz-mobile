import type { PickedImage } from "./media";
import type { components } from "./schema";

export type MessageFormValues = { text: string; photos: PickedImage[] };
export type CreateGroupFormValues = { groupName: string; members: string[] };
export type RenameGroupFormValues = { groupName: string };
export type ChatSearchFormValues = { search: string };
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
export type ApiChatMessage = components["schemas"]["Message"];
export type ApiLinkPreview = components["schemas"]["LinkPreview"];
export type ApiSharedCard = components["schemas"]["SharedCard"];
// a post, course or notes shared into a chat
export type ChatCardInput = components["schemas"]["CardRequest"];
// a message that is not text: one of a card, a poll, an event or a location
export type ChatContentInput = Pick<
  SendChatMessageInput,
  "card" | "poll" | "event" | "location"
>;
export type ApiChatMember = components["schemas"]["Member"];
export type ApiChatStudent = components["schemas"]["Student"];
export type CreateChatGroupInput = components["schemas"]["GroupRequest"];
export type ChatSettings = components["schemas"]["Settings"];
export type WhoCanMessage = ChatSettings["whoCanMessage"];
export type SendChatMessageInput =
  components["schemas"]["SendChatMessageInputBody"];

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
