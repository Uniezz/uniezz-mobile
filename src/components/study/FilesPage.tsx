import { useTranslation } from "react-i18next";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import type { CourseFile } from "@/@types";
import { toast } from "sonner-native";
import { useDeleteStudyFile, useOpenStudyFile, useStudyFiles } from "@/hooks";
import { Icon, UIIconButton, UIAlert } from "@/ui";
import { FILE_TYPES } from "@/utils";
import { StudyList } from "./StudyList";
import { StudyRow } from "./StudyRow";

type FilesPageProps = {
  /** the submitted search */
  query: string;
  universityId?: string;
  headerHeight: number;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

export function FilesPage({
  query,
  universityId,
  headerHeight,
  onScroll,
}: FilesPageProps) {
  const { t } = useTranslation();
  const {
    data,
    isPending,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useStudyFiles({
    q: query || undefined,
    universityId,
    mine: true,
  });
  const {
    mutateAsync: deleteFile,
    isPending: isDeleting,
    variables: deletingId,
  } = useDeleteStudyFile();
  const { openFile, openingId } = useOpenStudyFile();
  const files = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRefresh = () => refetch();
  const renderFile = (file: CourseFile) => {
    const label = FILE_TYPES[file.type];
    const handlePress = () => openFile(file.id);
    // every file here is the student's own, so each row can delete it, as on the web
    const handleDeletePress = () => {
      // one at a time: the file being deleted spins
      if (isDeleting) return;
      const confirmDelete = async () => {
        try {
          await deleteFile(file.id);
          toast.success(t("study.fileDeleted"));
        } catch {
          toast.error(t("apiState.error"));
        }
      };
      UIAlert.show(
        t("study.deleteFileTitle"),
        t("study.deleteFileDescription"),
        [
          { text: t("postComposer.cancel"), style: "cancel" },
          {
            text: t("app.remove"),
            style: "destructive",
            onPress: confirmDelete,
          },
        ],
      );
    };
    return (
      <StudyRow
        title={file.title}
        subtitle={t(label)}
        onPress={handlePress}
        isLoading={openingId === file.id}
        action={
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={t("study.deleteFile")}
            loading={isDeleting && deletingId === file.id}
            onPress={handleDeletePress}
          >
            <Icon
              name="trash"
              size={18}
              uniProps={(theme) => ({ color: theme.colors.red })}
            />
          </UIIconButton>
        }
      />
    );
  };

  return (
    <StudyList
      items={files}
      renderItem={renderFile}
      isPending={isPending}
      isError={isError}
      isFetchingNextPage={isFetchingNextPage}
      onRefresh={handleRefresh}
      onEndReached={handleEndReached}
      headerHeight={headerHeight}
      onScroll={onScroll}
    />
  );
}
