import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { CourseFile, StudyFileFilters } from "@/@types";
import {
  addCourseFile,
  deleteStudyFile,
  getCourseFiles,
  getStudyFile,
  searchStudyFiles,
} from "@/api";
import { previewImages, removeFromLists, STUDY_IMAGE_URL } from "@/utils";
import ExpoQuickLook from "@magrinj/expo-quick-look";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";

// file urls are short-lived links, so lists refresh often
export function useStudyFiles(filters: StudyFileFilters = {}) {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    queryKey: ["study", "files", filters],
    queryFn: ({ pageParam }) => searchStudyFiles(filters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useCourseFiles(courseId: string) {
  return useInfiniteQuery({
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    queryKey: ["study", "files", "course", courseId],
    queryFn: ({ pageParam }) => getCourseFiles(courseId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useDeleteStudyFile() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "study_file_delete" },
    mutationFn: deleteStudyFile,
    onSuccess: (_, id) =>
      removeFromLists<CourseFile>(
        queryClient,
        ["study", "files"],
        (file) => file.id === id,
      ),
  });
}

export function useAddCourseFile() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { analyticsAction: "course_file_add" },
    mutationFn: addCourseFile,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["study", "files"] }),
  });
}

// the file downloads before its preview opens, which takes a while: the row spins until then, and
// further taps wait for it instead of opening the file twice
export function useOpenStudyFile() {
  const { t } = useTranslation();
  const { mutate, isPending, variables } = useMutation({
    meta: { analyticsAction: "study_file_open" },
    mutationFn: async (id: string) => {
      const { url } = await getStudyFile(id);
      // photos open in the app's photo viewer; a PDF (or anything else) in the system preview
      if (STUDY_IMAGE_URL.test(url)) return previewImages([url]);
      await ExpoQuickLook.previewFile({ uri: url, editingMode: "disabled" });
    },
    onError: () => toast.error(t("apiState.error")),
  });
  const openFile = (id: string) => {
    if (!isPending) mutate(id);
  };
  return { openFile, openingId: isPending ? variables : undefined };
}
