import type {
  PickedFile,
  PickedImage,
  UploadContentType,
  UploadKind,
  UploadTimings,
} from "@/@types";
// not the @/utils barrel: utils/apiErrorKey imports @/api, so the barrel would cycle
import {
  CHAT_FILE_TYPES,
  compressImage,
  MAX_CHAT_FILE_MB,
  MAX_EXAM_PDF_MB,
  MAX_GIF_MB,
  MAX_IMAGE_MB,
  readFileBytes,
} from "@/utils/media";
import { api, ApiRequestError, apiError } from "./client";

// timings, when given, add up how long each step took (ms), to find what makes a send slow (UNI-318)
export async function uploadImage(
  image: PickedImage,
  kind: UploadKind,
  timings?: UploadTimings,
) {
  const startedAt = Date.now();
  const isPdf = kind === "exam" && image.mimeType === "application/pdf";
  const contentType = isPdf
    ? "application/pdf"
    : image.isGif
      ? "image/gif"
      : "image/jpeg";
  const maxMb = isPdf
    ? MAX_EXAM_PDF_MB
    : image.isGif
      ? MAX_GIF_MB
      : MAX_IMAGE_MB[kind];
  const errorKey = image.isGif
    ? "rewards.gifError"
    : kind === "exam"
      ? "study.materialsHint"
      : "postComposer.photosError";
  // anything but a PDF or a GIF is decoded as an image and sent as JPEG, so any photo format the device makes uploads
  const file = await (
    isPdf || image.isGif
      ? readFileBytes(image.uri)
      : compressImage(image.uri, kind)
  ).catch((error: unknown) => {
    throw new ApiRequestError(
      "POST /media/uploads",
      "file could not be read as an image",
      errorKey,
      error,
    );
  });
  const preparedAt = Date.now();
  const size = file.byteLength;
  if (size === 0 || size > maxMb * 1024 * 1024) {
    throw new ApiRequestError(
      "POST /media/uploads",
      "file size is not allowed",
      errorKey,
    );
  }
  const { data } = await api.POST("/media/uploads", {
    body: { kind, size, contentType },
  });
  const issuedAt = Date.now();
  const response = await fetch(data!.uploadUrl, {
    method: "PUT",
    headers: data!.headers,
    body: file,
  });
  if (!response.ok) {
    throw apiError(
      "PUT media upload",
      response,
      undefined,
      "postComposer.photosError",
    );
  }
  if (timings) {
    timings.prepareMs += preparedAt - startedAt;
    timings.urlMs += issuedAt - preparedAt;
    timings.putMs += Date.now() - issuedAt;
    timings.bytes += size;
  }
  return data!.mediaId;
}

// a document for a chat message, sent as it is under its name; the API refuses a type it does not take
export async function uploadChatFile(
  file: PickedFile,
  timings?: UploadTimings,
) {
  const startedAt = Date.now();
  const contentType = CHAT_FILE_TYPES.find((type) => type === file.mimeType);
  const bytes = await readFileBytes(file.uri).catch((error: unknown) => {
    throw new ApiRequestError(
      "POST /media/uploads",
      "file could not be read",
      "chat.fileError",
      error,
    );
  });
  const preparedAt = Date.now();
  const size = bytes.byteLength;
  if (!contentType || size === 0 || size > MAX_CHAT_FILE_MB * 1024 * 1024) {
    throw new ApiRequestError(
      "POST /media/uploads",
      "file type or size is not allowed",
      "chat.fileError",
    );
  }
  const { data } = await api.POST("/media/uploads", {
    body: {
      kind: "chat",
      size,
      contentType: contentType satisfies UploadContentType,
      fileName: file.name,
    },
  });
  const issuedAt = Date.now();
  const response = await fetch(data!.uploadUrl, {
    method: "PUT",
    headers: data!.headers,
    body: bytes,
  });
  if (!response.ok) {
    throw apiError("PUT media upload", response, undefined, "chat.fileError");
  }
  if (timings) {
    timings.prepareMs += preparedAt - startedAt;
    timings.urlMs += issuedAt - preparedAt;
    timings.putMs += Date.now() - issuedAt;
    timings.bytes += size;
  }
  return data!.mediaId;
}
