import { create } from "zustand";
import type { ChatTyping } from "@/@types";
import { CHAT_TYPING_TTL } from "@/utils";

type ChatTypingState = {
  /** conversation id → the students typing there now */
  typing: Record<string, ChatTyping[]>;
  /** a typing event: shown until CHAT_TYPING_TTL passes without another */
  setTyping: (event: ChatTyping) => void;
  /** a message from them, or the TTL ran out */
  clearTyping: (conversationId: string, userId: string) => void;
};

// one timer per student and conversation, renewed by each typing event
const timers = new Map<string, ReturnType<typeof setTimeout>>();
// the same empty list every time, so a selector of a quiet chat does not re-render
const NO_ONE_TYPING: ChatTyping[] = [];

// who is typing in each conversation: short-lived client state from the chat stream, never stored
export const useChatTypingStore = create<ChatTypingState>()((set, get) => ({
  typing: {},
  setTyping: (event) => {
    const { conversationId, userId } = event;
    const key = `${conversationId}:${userId}`;
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(
        () => get().clearTyping(conversationId, userId),
        CHAT_TYPING_TTL,
      ),
    );
    set(({ typing }) => {
      const typists = typing[conversationId] ?? NO_ONE_TYPING;
      return typists.some((typist) => typist.userId === userId)
        ? { typing }
        : { typing: { ...typing, [conversationId]: [...typists, event] } };
    });
  },
  clearTyping: (conversationId, userId) => {
    const key = `${conversationId}:${userId}`;
    clearTimeout(timers.get(key));
    timers.delete(key);
    set(({ typing }) => {
      const typists = typing[conversationId];
      if (!typists?.some((typist) => typist.userId === userId))
        return { typing };
      return {
        typing: {
          ...typing,
          [conversationId]: typists.filter(
            (typist) => typist.userId !== userId,
          ),
        },
      };
    });
  },
}));

// the students typing in a conversation, the signed-in one included if the API echoes them
export const useChatTyping = (conversationId: string) =>
  useChatTypingStore(({ typing }) => typing[conversationId] ?? NO_ONE_TYPING);
