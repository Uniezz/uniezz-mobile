import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { openAuthSessionAsync } from "expo-web-browser";
import { Platform } from "react-native";
import { toast } from "sonner-native";
import type { PickedImage } from "@/@types";
import {
  confirmMyUsosVerification,
  getMyVerification,
  requestMyVerification,
  startMyUsosVerification,
  uploadImage,
  verifyMyStudentEmail,
} from "@/api";
import i18n from "@/internationalization";
import {
  apiErrorKey,
  USOS_REDIRECT_URL,
  VERIFICATION_GC_TIME,
  VERIFICATION_STALE_TIME,
} from "@/utils";

// the latest student ID request: pending, approved or declined with a reason; null when none was sent
export function useMyVerification(enabled = true) {
  return useQuery({
    staleTime: VERIFICATION_STALE_TIME,
    gcTime: VERIFICATION_GC_TIME,
    queryKey: ["verification", "me"],
    queryFn: getMyVerification,
    enabled,
  });
}

// the account is verified at once: the profile refetches, so the badge shows and the limits lift
function useFinishVerification() {
  const queryClient = useQueryClient();
  return () => {
    router.dismissTo("/profile");
    return queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
  };
}

const showVerifyError = (error: unknown) =>
  toast.error(i18n.t(apiErrorKey(error, "verify.failed")));

// one photo of the student ID from the camera, for a moderator; the result comes by push
export function useRequestVerification() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "verification_request" },
    // both sides of the student ID, in one request
    mutationFn: async ({
      front,
      back,
    }: {
      front: PickedImage;
      back: PickedImage;
    }) => {
      const [frontId, backId] = await Promise.all([
        uploadImage(front, "student_id"),
        uploadImage(back, "student_id"),
      ]);
      return requestMyVerification(frontId, backId);
    },
    onSuccess: (request) =>
      queryClient.setQueryData(["verification", "me"], request),
    onError: showVerifyError,
  });
}

export function useVerifyStudentEmail() {
  const finishVerification = useFinishVerification();
  return useMutation({
    meta: { analyticsAction: "verification_email" },
    mutationFn: verifyMyStudentEmail,
    onSuccess: finishVerification,
  });
}

export function useConfirmUsosVerification() {
  const finishVerification = useFinishVerification();
  return useMutation({
    meta: { analyticsAction: "verification_usos" },
    mutationFn: confirmMyUsosVerification,
    onSuccess: finishVerification,
    onError: (error) => {
      showVerifyError(error);
      router.dismissTo("/verify");
    },
  });
}

// USOS in the system browser, as the USOS login; the backend sends it back with a linkCode. Android gets
// the redirect as a deep link, which +native-intent routes to /finish; iOS only through this promise
export function useStartUsosVerification() {
  const { mutate: confirm } = useConfirmUsosVerification();
  return useMutation({
    meta: { analyticsAction: "verification_usos_start" },
    mutationFn: async (university: string) => {
      const authorizeUrl = await startMyUsosVerification(university);
      const result = await openAuthSessionAsync(
        authorizeUrl,
        USOS_REDIRECT_URL.href,
        { preferEphemeralSession: true },
      );
      if (Platform.OS !== "ios" || result.type !== "success") return;
      const callback = new URL(result.url);
      const linkCode = callback.searchParams.get("linkCode");
      if (linkCode) confirm(linkCode);
      else throw new Error(callback.searchParams.get("error") ?? "no linkCode");
    },
    onError: showVerifyError,
  });
}
