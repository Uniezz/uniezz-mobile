import {
  ImageManipulator,
  type ImageManipulatorContext,
  SaveFormat,
} from "expo-image-manipulator";
import type { UploadContentType, UploadKind } from "@/@types";

export const MAX_IMAGE_MB: Record<UploadKind, number> = {
  avatar: 5,
  banner: 10,
  feed: 10,
  chat: 10,
  exam: 10,
  dorm: 10,
  group_avatar: 5,
  student_id: 10,
};

// a GIF avatar goes up uncompressed, so its limit is the API's own
export const MAX_GIF_MB = 2;

export const MAX_POST_PHOTOS = 10;

// exam uploads also take PDFs, with a larger limit than images
export const MAX_EXAM_PDF_MB = 20;

// documents a chat message may carry beside its photos, as the API takes them
export const CHAT_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "application/zip",
] as const satisfies readonly UploadContentType[];

export const MAX_CHAT_FILE_MB = 20;

// a file's size as the chat shows it under its name: "482 KB", "3.4 MB"
export const formatFileSize = (bytes: number, locale: string) => {
  const isMegabytes = bytes >= 1024 * 1024;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: isMegabytes ? "megabyte" : "kilobyte",
    unitDisplay: "short",
    maximumFractionDigits: isMegabytes ? 1 : 0,
  }).format(Math.max(bytes / (isMegabytes ? 1024 * 1024 : 1024), 1));
};

// the label a file shows instead of a preview: its extension, as "PDF" or "DOCX"
export const fileExtension = (name: string | null | undefined) => {
  const dot = name?.lastIndexOf(".") ?? -1;
  return name && dot > 0 ? name.slice(dot + 1, dot + 5).toUpperCase() : "";
};

// the longest side an image starts from before upload; exam photos start at full size so notes stay legible
export const MAX_IMAGE_EDGE: Record<UploadKind, number | null> = {
  avatar: 1600,
  banner: 2400,
  feed: 1600,
  chat: 1600,
  exam: null,
  dorm: 1600,
  group_avatar: 1600,
  // full size, so the moderator can read the card
  student_id: null,
};

// the smallest longest side the size fitting goes down to
const MIN_IMAGE_EDGE = 320;

// arrayBuffer skips React Native's Blob, which copies the file through base64
export const readFileBytes = (uri: string) =>
  fetch(uri).then((response) => response.arrayBuffer());

// renders a manipulation and frees the context, which otherwise waits for the GC
const render = async (context: ImageManipulatorContext) => {
  try {
    return await context.renderAsync();
  } finally {
    context.release();
  }
};

// re-encodes any picked photo (HEIC, a Live Photo's still, PNG, WebP) as JPEG within its kind's size limit:
// it starts from the kind's longest side and shrinks it by a quarter until the file fits.
// Decoded bitmaps take tens of MB, so each is released as soon as it is saved
export const compressImage = async (uri: string, kind: UploadKind) => {
  const maxBytes = MAX_IMAGE_MB[kind] * 1024 * 1024;
  const original = await render(ImageManipulator.manipulate(uri));
  try {
    const isLandscape = original.width >= original.height;
    const longest = Math.max(original.width, original.height);
    let edge = Math.min(longest, MAX_IMAGE_EDGE[kind] ?? longest);
    for (;;) {
      const image =
        edge < longest
          ? await render(
              ImageManipulator.manipulate(original).resize(
                isLandscape ? { width: edge } : { height: edge },
              ),
            )
          : original;
      try {
        const saved = await image.saveAsync({
          compress: 0.8,
          format: SaveFormat.JPEG,
        });
        const bytes = await readFileBytes(saved.uri);
        // at the floor the caller's size check rejects what still does not fit
        if (bytes.byteLength <= maxBytes || edge <= MIN_IMAGE_EDGE) {
          return bytes;
        }
      } finally {
        if (image !== original) image.release();
      }
      edge = Math.max(Math.round(edge * 0.75), MIN_IMAGE_EDGE);
    }
  } finally {
    original.release();
  }
};
