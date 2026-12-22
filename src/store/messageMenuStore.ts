import { create } from "zustand";
import type { ChatMessageMenu } from "@/@types";

// the message menu open over the chat (MessageMenu, mounted once by the chat screen); none keeps it closed
export const useMessageMenuStore = create<{ menu: ChatMessageMenu | null }>(
  () => ({ menu: null }),
);

export const openMessageMenu = (menu: ChatMessageMenu) =>
  useMessageMenuStore.setState({ menu });

export const closeMessageMenu = () =>
  useMessageMenuStore.setState({ menu: null });
