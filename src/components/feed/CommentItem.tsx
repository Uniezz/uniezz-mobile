import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { KeyboardController } from "react-native-keyboard-controller";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { FeedComment } from "@/@types";
import { useCommentReplies, useDeleteFeedComment } from "@/hooks";
import {
  UIPressable,
  UIAvatar,
  UISpinner,
  UILinkText,
  UIStaffBadge,
  UIStudentName,
  UIText,
  UIUniversityLogo,
  UIAlert,
} from "@/ui";
import {
  authorName,
  postDate,
  profileHref,
  staffAccessibilityName,
} from "@/utils";
import { LikeButton } from "./LikeButton";
// the file, not the @/components/profile barrel: profile imports this feature back
import { VerifiedTick } from "@/components/profile/VerifiedTick";

type CommentItemProps = {
  comment: FeedComment;
  myId?: string;
  onReply: (comment: FeedComment) => void;
  /** edits happen in the post's comment field */
  onEdit: (comment: FeedComment) => void;
  onReport: (comment: FeedComment) => void;
};

export const CommentItem = ({
  comment,
  myId,
  onReply,
  onEdit,
  onReport,
}: CommentItemProps) => {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const isTopLevel = comment.parentId === null;
  const isMine = Boolean(myId && comment.author?.id === myId);
  const { data: replies } = useCommentReplies(
    comment.id,
    expanded && isTopLevel,
  );
  const { mutateAsync: deleteComment, isPending: isDeleting } =
    useDeleteFeedComment();
  const name = authorName(comment.author) || t("apiState.student");
  const nameLabel = staffAccessibilityName(name, comment.author, t);

  const handleAuthorPress = () => {
    if (!comment.author) return;
    router.push(profileHref(comment.author.id, myId));
  };
  const handleReplyPress = () => onReply(comment);
  const handleReportPress = () => onReport(comment);
  const handleEditPress = () => onEdit(comment);
  const handleToggleReplies = () => setExpanded(!expanded);

  const confirmDelete = async () => {
    try {
      await deleteComment(comment);
    } catch {
      toast.error(t("apiState.error"));
    }
  };

  // the alert takes the field's focus and iOS gives it back after, so the keyboard would close and reopen
  const handleDeletePress = async () => {
    await KeyboardController.dismiss();
    UIAlert.show(
      t("apiState.deleteCommentTitle"),
      t("apiState.deleteCommentDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        { text: t("app.remove"), style: "destructive", onPress: confirmDelete },
      ],
    );
  };

  return (
    <View style={styles.item(isTopLevel)}>
      <View style={styles.comment}>
        <UIPressable
          hitSlop={6}
          accessibilityRole="link"
          accessibilityLabel={name}
          disabled={!comment.author}
          onPress={handleAuthorPress}
        >
          <UIAvatar
            size={isTopLevel ? "sm" : "xs"}
            imageSrc={comment.author?.avatarUrl}
            frame={comment.author?.style?.frame}
          />
        </UIPressable>
        <View style={styles.content}>
          <UIPressable
            accessibilityRole="link"
            accessibilityLabel={nameLabel}
            disabled={!comment.author}
            onPress={handleAuthorPress}
            style={styles.top}
          >
            <View style={styles.nameLine}>
              <UIStudentName
                name={name}
                look={comment.author?.style}
                size="body"
                weight="semibold"
                numberOfLines={1}
                style={styles.name}
              />
              {comment.author ? (
                <UIUniversityLogo id={comment.author.universityId} size="xxs" />
              ) : null}
              {comment.author ? <VerifiedTick /> : null}
            </View>
            <View style={styles.nameLine}>
              <UIStaffBadge staff={comment.author} size="sm" />
              <UIText size="xs" color="secondary">
                {postDate(
                  { eventDate: null, createdAt: comment.createdAt },
                  i18n.resolvedLanguage ?? "en",
                )}
              </UIText>
            </View>
          </UIPressable>
          {comment.deleted ? (
            <UIText color="secondary" style={styles.text}>
              {t("apiState.deletedComment")}
            </UIText>
          ) : (
            <UILinkText color="soft" style={styles.text}>
              {comment.content ?? ""}
            </UILinkText>
          )}
          {comment.deleted ? null : (
            <View style={styles.actions}>
              <LikeButton
                id={comment.id}
                kind="comment"
                liked={comment.likedByMe}
                count={comment.likesCount}
              />
              {isTopLevel ? (
                <UIPressable
                  accessibilityRole="button"
                  onPress={handleReplyPress}
                  hitSlop={6}
                >
                  <UIText size="sm" weight="semibold" color="secondary">
                    {t("apiState.reply")}
                  </UIText>
                </UIPressable>
              ) : null}
              {isMine ? (
                <>
                  <UIPressable
                    accessibilityRole="button"
                    onPress={handleEditPress}
                    hitSlop={6}
                  >
                    <UIText size="sm" weight="semibold" color="secondary">
                      {t("app.edit")}
                    </UIText>
                  </UIPressable>
                  <UIPressable
                    accessibilityRole="button"
                    accessibilityState={{ busy: isDeleting }}
                    disabled={isDeleting}
                    onPress={handleDeletePress}
                    hitSlop={6}
                  >
                    {isDeleting ? (
                      <UISpinner />
                    ) : (
                      <UIText size="sm" weight="semibold" color="error">
                        {t("app.remove")}
                      </UIText>
                    )}
                  </UIPressable>
                </>
              ) : (
                <UIPressable
                  accessibilityRole="button"
                  accessibilityLabel={t("report.comment")}
                  onPress={handleReportPress}
                  hitSlop={6}
                >
                  <UIText size="sm" weight="semibold" color="secondary">
                    {t("report.action")}
                  </UIText>
                </UIPressable>
              )}
            </View>
          )}
          {isTopLevel && comment.repliesCount > 0 ? (
            <UIPressable
              accessibilityRole="button"
              onPress={handleToggleReplies}
              hitSlop={6}
            >
              <UIText size="sm" weight="semibold" color="link">
                {expanded
                  ? t("apiState.hideReplies")
                  : t("apiState.showReplies", { total: comment.repliesCount })}
              </UIText>
            </UIPressable>
          ) : null}
        </View>
      </View>
      {expanded
        ? replies?.pages
            .flatMap((page) => page.items ?? [])
            .map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                myId={myId}
                onReply={onReply}
                onEdit={onEdit}
                onReport={onReport}
              />
            ))
        : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  item: (isTopLevel: boolean) => ({
    paddingLeft: isTopLevel ? 0 : theme.s(42),
  }),
  comment: {
    flexDirection: "row",
    gap: theme.s(10),
    paddingVertical: theme.vs(9),
    paddingHorizontal: theme.s(4),
  },
  content: {
    flex: 1,
    gap: theme.vs(6),
  },
  // the date under the name, as in the post's author row
  top: {
    gap: theme.vs(1),
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  name: {
    flexShrink: 1,
  },
  text: {
    lineHeight: theme.vs(15 * 1.4),
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(16),
  },
}));
