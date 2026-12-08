import type { components } from "./schema";

export type UploadKind = components["schemas"]["CreateUploadInputBody"]["kind"];
export type UploadContentType =
  components["schemas"]["CreateUploadInputBody"]["contentType"];

export type PickedImage = {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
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
