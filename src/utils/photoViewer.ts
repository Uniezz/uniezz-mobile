import { usePhotoViewerStore } from "@/store/photoViewerStore";

// opens the full-screen viewer on `index`; the student swipes through every photo in `urls`
export const previewImages = (urls: string[], index = 0) =>
  usePhotoViewerStore.setState({ urls, index });

// how far a photo is pulled down or up before letting go closes the viewer
export const PHOTO_VIEWER_CLOSE_PULL = 120;
