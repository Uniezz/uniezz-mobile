import { Keyboard } from "react-native";
import { usePhotoViewerStore } from "@/store/photoViewerStore";

// opens the full-screen viewer on `index`; the student swipes through every photo in `urls`. The
// keyboard closes first: iOS brings it back over the Modal's close, without the thread lifting
export const previewImages = (urls: string[], index = 0) => {
  Keyboard.dismiss();
  usePhotoViewerStore.setState({ urls, index });
};

// how far a photo is pulled down or up before letting go closes the viewer
export const PHOTO_VIEWER_CLOSE_PULL = 120;
