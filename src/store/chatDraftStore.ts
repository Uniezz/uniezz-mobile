import { createMMKV } from "react-native-mmkv";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ChatDraft } from "@/@types";
import { mergeChatDraft } from "@/utils/chat";

const storage = createMMKV({ id: "chat-drafts" });

const EMPTY_DRAFT: ChatDraft = { text: "", photos: [] };

type ChatDraftState = {
  /** conversation id → what its composer holds */
  drafts: Record<string, ChatDraft>;
  setDraft: (id: string, draft: Partial<ChatDraft>) => void;
  /** a failed send back into the composer, beside what was typed since */
  restoreDraft: (id: string, failed: ChatDraft) => void;
  /** on sign-out, so the next account never sees them */
  clearDrafts: () => void;
  /** the chat on screen, with its draft as it was when it opened: the chat list under it shows that
   * draft until the chat closes, so typing never redraws the list */
  openChat?: { id: string; draft?: ChatDraft };
  setOpenChat: (id?: string) => void;
};

// each chat's unsent text, photos and quote, as in Telegram. The text and quote survive a restart; the
// photos are temporary files, so they are kept only while the app runs
export const useChatDraftStore = create<ChatDraftState>()(
  persist(
    (set) => ({
      drafts: {},
      setDraft: (id, draft) =>
        set(({ drafts }) => ({
          drafts: {
            ...drafts,
            [id]: { ...EMPTY_DRAFT, ...drafts[id], ...draft },
          },
        })),
      restoreDraft: (id, failed) =>
        set(({ drafts }) => ({
          drafts: {
            ...drafts,
            [id]: mergeChatDraft(drafts[id] ?? EMPTY_DRAFT, failed),
          },
        })),
      clearDrafts: () => set({ drafts: {} }),
      setOpenChat: (id) =>
        set(({ drafts }) => ({
          openChat: id ? { id, draft: drafts[id] } : undefined,
        })),
    }),
    {
      name: "chat-drafts",
      storage: createJSONStorage(() => ({
        getItem: (name) => storage.getString(name) ?? null,
        setItem: (name, value) => storage.set(name, value),
        removeItem: (name) => {
          storage.remove(name);
        },
      })),
      partialize: ({ drafts }) => ({
        drafts: Object.fromEntries(
          Object.entries(drafts).map(([id, { text, replyTo }]) => [
            id,
            { text, photos: [], replyTo },
          ]),
        ),
      }),
    },
  ),
);

// one chat's draft read once, outside render subscriptions
export const getChatDraft = (id: string) =>
  useChatDraftStore.getState().drafts[id] ?? EMPTY_DRAFT;
