import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { ReviewDormInput } from "@/@types";
import { $api } from "@/api";
import { apiErrorKey } from "@/utils";
import { useUploadImages } from "./useMedia";

// every dorm, by name; a university narrows it to the dorms near it. A null cursor is left out of the
// request, where an undefined one would send 0
export const useDorms = (universityId?: string) =>
  $api.useInfiniteQuery(
    "get",
    "/housing/dorms",
    { params: { query: { limit: 20, universityId } } },
    {
      staleTime: 10 * 60_000,
      gcTime: 30 * 60_000,
      // keeps the current dorms on screen while another university's load, instead of a skeleton flash
      placeholderData: keepPreviousData,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

export const useDorm = (id: string) =>
  $api.useQuery(
    "get",
    "/housing/dorms/{id}",
    { params: { path: { id } } },
    { staleTime: 10 * 60_000, gcTime: 30 * 60_000 },
  );

// approved photos, newest first; the first is the cover
export const useDormPhotos = (id: string) =>
  $api.useQuery(
    "get",
    "/housing/dorms/{id}/photos",
    { params: { path: { id }, query: { limit: 30 } } },
    { staleTime: 10 * 60_000, gcTime: 30 * 60_000 },
  );

// students' reviews, newest first, without their authors
export const useDormReviews = (id: string) =>
  $api.useInfiniteQuery(
    "get",
    "/housing/dorms/{id}/reviews",
    { params: { path: { id }, query: { limit: 20 } } },
    {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      initialPageParam: null,
      getNextPageParam: (page) => page.nextCursor,
    },
  );

// up to the 30 newest Google Maps reviews, kept apart from students' reviews
export const useDormGoogleReviews = (id: string) =>
  $api.useQuery(
    "get",
    "/housing/dorms/{id}/google-reviews",
    { params: { path: { id }, query: { limit: 30 } } },
    { staleTime: 60 * 60_000, gcTime: 60 * 60_000 },
  );

// the dorm's average, the student's own stars and the reviews all change with a review
const invalidateDorm = (
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
) =>
  Promise.all(
    [
      // this dorm's only, not every dorm opened before
      ["get", "/housing/dorms/{id}", { params: { path: { id } } }],
      ["get", "/housing/dorms/{id}/reviews", { params: { path: { id } } }],
      ["get", "/housing/dorms"],
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );

// one review per student: writing again replaces it
export function useReviewDorm(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "put",
    "/housing/dorms/{id}/review",
    {
      meta: { analyticsAction: "dorm_review" },
      onSuccess: () => invalidateDorm(queryClient, id),
    },
  );
  return {
    review: (body: ReviewDormInput) =>
      mutateAsync({ params: { path: { id } }, body }),
    isPending,
  };
}

export function useDeleteMyDormReview(id: string) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = $api.useMutation(
    "delete",
    "/housing/dorms/{id}/review",
    {
      meta: { analyticsAction: "dorm_review_delete" },
      onSuccess: () => invalidateDorm(queryClient, id),
    },
  );
  return {
    deleteReview: () => mutateAsync({ params: { path: { id } } }),
    isPending,
  };
}

// a student proposes a photo from the library; it shows on the dorm page once a moderator approves it
export function useProposeDormPhoto(id: string) {
  const { t } = useTranslation();
  const { mutateAsync: uploadImages, isPending: isUploading } =
    useUploadImages("dorm");
  const { mutateAsync: propose, isPending: isProposing } = $api.useMutation(
    "post",
    "/housing/dorms/{id}/photos/proposals",
    { meta: { analyticsAction: "dorm_photo_propose" } },
  );
  // the picker resolves a while after it closes, as it prepares the photos: callers spin meanwhile
  const [isPicking, setIsPicking] = useState(false);
  const proposePhoto = async () => {
    setIsPicking(true);
    const result = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    }).finally(() => setIsPicking(false));
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    const { uri, mimeType, fileSize } = asset;
    // one toast: it shows the work, then turns into the outcome
    const toastId = toast.loading(t("app.processingPhotos"));
    try {
      for (const mediaId of await uploadImages([{ uri, mimeType, fileSize }]))
        await propose({ params: { path: { id } }, body: { mediaId } });
      toast.success(t("housing.photoProposed"), { id: toastId });
    } catch (error) {
      toast.error(t(apiErrorKey(error)), { id: toastId });
    }
  };
  return {
    proposePhoto,
    isPending: isPicking || isUploading || isProposing,
  };
}
