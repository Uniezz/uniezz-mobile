import type { PickedImage, UploadKind, UploadTimings } from "@/@types";
// not the @/utils barrel: utils/apiErrorKey imports @/api, so the barrel would cycle
import {
  compressImage,
  MAX_EXAM_PDF_MB,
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
  const contentType = isPdf ? "application/pdf" : "image/jpeg";
  const errorKey =
    kind === "exam" ? "study.materialsHint" : "postComposer.photosError";
  // anything but a PDF is decoded as an image and sent as JPEG, so any photo format the device makes uploads
  const file = await (
    isPdf ? readFileBytes(image.uri) : compressImage(image.uri, kind)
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
  if (
    size === 0 ||
    size > (isPdf ? MAX_EXAM_PDF_MB : MAX_IMAGE_MB[kind]) * 1024 * 1024
  ) {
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
