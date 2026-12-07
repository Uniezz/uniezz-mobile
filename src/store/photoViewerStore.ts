import { create } from "zustand";

// the photos UIPhotoViewer shows full screen and the one it opens on; none keeps it closed
export const usePhotoViewerStore = create<{ urls: string[]; index: number }>(
  () => ({ urls: [], index: 0 }),
);

export const closePhotoViewer = () =>
  usePhotoViewerStore.setState({ urls: [], index: 0 });

// the gallery reports each swipe, so the counter follows it
export const setPhotoViewerIndex = (index: number) =>
  usePhotoViewerStore.setState({ index });
