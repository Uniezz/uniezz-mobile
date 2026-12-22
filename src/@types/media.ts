import type { components } from "./schema";

// a campaign's picture is uploaded in the admin panel, never here
export type UploadKind = Exclude<
  components["schemas"]["CreateUploadInputBody"]["kind"],
  "campaign"
>;
export type UploadContentType =
  components["schemas"]["CreateUploadInputBody"]["contentType"];

export type PickedImage = {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
  /** uploaded as it is, so it keeps moving: a GIF avatar */
  isGif?: boolean;
  /** a document picked for a chat carries its file name; a photo has none */
  name?: string;
};
// a picked document; its name becomes the attached material's title
export type PickedFile = PickedImage & { name: string };

// how long each step of the uploads behind one send took, in ms, and how many bytes went up
export type UploadTimings = {
  prepareMs: number;
  urlMs: number;
  putMs: number;
  bytes: number;
};
