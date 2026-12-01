import { create } from "zustand";
import type { ApiChatMessage, PickedImage } from "@/@types";

// what a failed message with photos was, so Retry can send it again
export type FailedChatSend = {
  text: string;
  photos: PickedImage[];
  replyTo?: ApiChatMessage;
};

type ChatFailedSendState = {
  /** pending message id → what it was */
  failed: Record<string, FailedChatSend>;
  markFailed: (messageId: string, send: FailedChatSend) => void;
  clearFailed: (messageId: string) => void;
};

// messages with photos that failed to send stay in the thread, marked, with Retry (UNI-318); only this
// session remembers them, as the photos are files on this device
export const useChatFailedSendStore = create<ChatFailedSendState>()((set) => ({
  failed: {},
  markFailed: (messageId, send) =>
    set(({ failed }) => ({ failed: { ...failed, [messageId]: send } })),
  clearFailed: (messageId) =>
    set(({ failed }) => {
      if (!(messageId in failed)) return { failed };
      const { [messageId]: _, ...rest } = failed;
      return { failed: rest };
    }),
}));

// whether a pending message failed to send
export const useIsChatSendFailed = (messageId: string) =>
  useChatFailedSendStore(({ failed }) => messageId in failed);
