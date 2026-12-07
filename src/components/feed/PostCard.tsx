import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiFeedPost } from "@/@types";
import { Icon, UILinkText, UIPressable, UIText } from "@/ui";
import { formatCompactCount, postDate } from "@/utils";
import { LikeButton } from "./LikeButton";
import { PostMedia } from "./PostMedia";
import { PostTag } from "./PostTag";
import { SaveButton } from "./SaveButton";

type PostCardProps = {
  post: ApiFeedPost;
  /** Send to chat, beside Save; left out while chat is off */
  onSharePress?: () => void;
};

// the full post on its own screen, as on Instagram: the photos in a square across the screen (or the
// title on a square of colour when there are none), the actions, then the text. The author is in the
// screen's header
export const PostCard = ({ post, onSharePress }: PostCardProps) => {
  const { t, i18n } = useTranslation();
  const eventDate =
    post.type === "event" && post.eventDate
      ? postDate(post, i18n.resolvedLanguage ?? "en")
      : "";
  const hasMedia = Boolean(post.mediaUrls?.length);
  const tags = post.tags?.length ? (
    <View style={styles.tags}>
      {post.tags.map((tag) => (
        <PostTag key={tag} tag={tag} />
      ))}
    </View>
  ) : null;

  return (
    <View style={styles.post}>
      {post.mediaUrls?.length ? (
        <PostMedia urls={post.mediaUrls} />
      ) : (
        // grows past a square when the text is long, so nothing is cut
        <View style={styles.textCover}>
          <UIText weight="bold" style={styles.coverTitle}>
            {post.title}
          </UIText>
          {post.content ? (
            <UILinkText size="rg" color="soft" style={styles.body}>
              {post.content}
            </UILinkText>
          ) : null}
        </View>
      )}
      <View style={styles.actions}>
        <LikeButton
          id={post.id}
          kind="post"
          liked={post.likedByMe}
          count={post.likesCount}
        />
        <View
          accessible
          accessibilityLabel={t("feed.commentsCount", {
            count: post.commentsCount,
          })}
          style={styles.row}
        >
          <Icon
            name="message-circle"
            size={16}
            uniProps={(theme) => ({ color: theme.colors.white60 })}
          />
          <UIText size="sm" weight="semibold" color="secondary">
            {formatCompactCount(post.commentsCount)}
          </UIText>
        </View>
        {onSharePress ? (
          <UIPressable
            accessibilityRole="button"
            accessibilityLabel={t("chat.sendToChat")}
            hitSlop={8}
            onPress={onSharePress}
            style={styles.row}
          >
            <Icon
              name="share"
              size={16}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
          </UIPressable>
        ) : null}
        <View style={styles.grow} />
        <SaveButton id={post.id} saved={post.savedByMe} />
      </View>
      <View style={styles.caption}>
        {hasMedia ? (
          <UIText weight="bold" style={styles.title}>
            {post.title}
          </UIText>
        ) : null}
        {eventDate ? (
          <View style={styles.row}>
            <Icon
              name="calendar"
              size={16}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
            <UIText size="sm" color="secondary">
              {eventDate}
            </UIText>
          </View>
        ) : null}
        {hasMedia && post.content ? (
          <UILinkText size="rg" color="soft" style={styles.body}>
            {post.content}
          </UILinkText>
        ) : null}
        {tags}
        <View style={styles.row}>
          <Icon
            name="users"
            size={14}
            uniProps={(theme) => ({ color: theme.colors.iconMuted })}
          />
          <UIText size="xs" color="secondary">
            {post.university === "all"
              ? t("feed.allStudents")
              : post.university.toUpperCase()}
          </UIText>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  post: {
    gap: theme.vs(12),
  },
  // the photo square's place for a post without photos: across the screen, at least as tall as wide
  textCover: {
    minHeight: rt.screen.width,
    marginHorizontal: -theme.s(16),
    paddingHorizontal: theme.s(26),
    paddingVertical: theme.vs(28),
    justifyContent: "center",
    gap: theme.vs(14),
    backgroundColor: theme.colors.purpleOnInk,
  },
  coverTitle: {
    fontSize: theme.vs(30),
    lineHeight: theme.vs(30 * 1.2),
    letterSpacing: -0.6,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(18),
  },
  caption: {
    gap: theme.vs(8),
  },
  title: {
    fontSize: theme.vs(20),
    lineHeight: theme.vs(20 * 1.3),
    letterSpacing: -0.3,
  },
  body: {
    lineHeight: theme.vs(16 * 1.55),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
  },
  grow: {
    flex: 1,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.s(8),
  },
}));
