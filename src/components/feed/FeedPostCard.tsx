import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Platform, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiFeedPost, FeedFilters } from "@/@types";
import { Icon, UIImage, UILinkText, UIPressable, UIText } from "@/ui";
import { formatCompactCount, postDate, postFrameColor } from "@/utils";
import { AuthorRow } from "./AuthorRow";
import { LikeButton } from "./LikeButton";
import { PostEventBadge } from "./PostEventBadge";
import { SaveButton } from "./SaveButton";

type FeedPostCardProps = {
  post: ApiFeedPost;
  // Active list filters, so previous/next on the post screen stays inside this list.
  filters?: FeedFilters;
  /** opens the screen's "Send to chat" sheet; left out while chat is off */
  onSharePress?: (postId: string) => void;
};

// a post with a photo shows it across the whole card, the title, a teaser and the actions over its dark
// lower part; a post without one is the same text on the glass card
export const FeedPostCard = ({
  post,
  filters,
  onSharePress,
}: FeedPostCardProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const cover = post.mediaUrls?.[0];
  const hasCover = Boolean(cover);
  const createdAt = postDate(
    { eventDate: null, createdAt: post.createdAt },
    locale,
  );
  const eventDate = post.eventDate ? postDate(post, locale) : "";
  const handlePress = () =>
    router.push({
      pathname: "/post/[id]",
      params: { ...filters, id: post.id },
    });
  const handleSharePress = () => onSharePress?.(post.id);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${t("app.viewPost")}: ${post.title}`}
      onPress={handlePress}
    >
      {/* a plain View, not UIGlass: a blur per card made the feed scroll heavy on iOS */}
      <View style={styles.card(hasCover)}>
        {cover ? (
          <>
            <UIImage
              source={{ uri: cover }}
              recyclingKey={cover}
              // kept in memory: a recycled row, such as on a profile tab switch, shows it without a disk read
              cachePolicy="memory-disk"
              fallback={undefined}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
            <View pointerEvents="none" style={styles.shade} />
          </>
        ) : (
          <Text
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={styles.quote}
          >
            {"\u201D"}
          </Text>
        )}
        <View style={styles.top}>
          <AuthorRow
            author={post.author}
            meta={createdAt}
            inline={!hasCover}
            // an author-scoped list sits on that author's profile
            disabled={Boolean(filters?.authorId)}
          />
          {eventDate ? <PostEventBadge date={eventDate} /> : null}
        </View>
        <View style={styles.bottom}>
          <UIText weight="bold" style={styles.title(hasCover)}>
            {post.title}
          </UIText>
          {post.content ? (
            <UILinkText
              color={hasCover ? "soft" : "secondary"}
              numberOfLines={hasCover ? 2 : 3}
              style={styles.preview}
            >
              {post.content}
            </UILinkText>
          ) : null}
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
              style={styles.comments}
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
            <SaveButton id={post.id} saved={post.savedByMe} />
            {onSharePress ? (
              <UIPressable
                accessibilityRole="button"
                accessibilityLabel={t("chat.sendToChat")}
                hitSlop={8}
                onPress={handleSharePress}
                style={styles.share}
              >
                <Icon
                  name="share"
                  size={16}
                  uniProps={(theme) => ({ color: theme.colors.white60 })}
                />
              </UIPressable>
            ) : null}
          </View>
        </View>
        {typeof post.frameHue === "number" ? (
          <View pointerEvents="none" style={styles.frame(post.frameHue)} />
        ) : null}
      </View>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // with a photo the card is the photo's height and its text sits at the bottom
  card: (hasCover: boolean) => ({
    minHeight: hasCover ? theme.vs(360) : undefined,
    justifyContent: "space-between",
    gap: theme.vs(16),
    padding: theme.s(16),
    overflow: "hidden",
    borderRadius: theme.vs(24),
    borderWidth: 1,
    borderColor: theme.colors.white14,
    backgroundColor: theme.colors.white3,
    experimental_backgroundImage: hasCover
      ? undefined
      : `linear-gradient(to bottom, ${theme.colors.white5}, ${theme.colors.white0} 70%)`,
  }),
  // a bought border, over the card's own, so the card keeps its size
  frame: (hue: number) => ({
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.vs(23),
    borderWidth: theme.vs(1.5),
    borderColor: postFrameColor(hue),
  }),
  // dark at the top under the author and solid under the text, so a busy photo never fights the title
  shade: {
    ...StyleSheet.absoluteFillObject,
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.ink90} 0%, ${theme.colors.ink50} 14%, ${theme.colors.ink0} 30%, ${theme.colors.ink0} 35%, ${theme.colors.ink90} 72%, ${theme.colors.ink} 100%)`,
  },
  // a post without a photo carries a large quote mark in its corner, so it reads as said by its author
  quote: {
    position: "absolute",
    top: 0,
    right: 0,
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: theme.vs(180),
    lineHeight: theme.vs(180),
    fontWeight: "800",
    color: theme.colors.purple20,
  },
  top: {
    gap: theme.vs(10),
    alignItems: "flex-start",
  },
  bottom: {
    gap: theme.vs(8),
  },
  title: (hasCover: boolean) => ({
    fontSize: theme.vs(hasCover ? 22 : 19),
    lineHeight: theme.vs((hasCover ? 22 : 19) * 1.3),
    letterSpacing: -0.2,
  }),
  preview: {
    lineHeight: theme.vs(15 * 1.5),
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(18),
    paddingTop: theme.vs(4),
  },
  // the share button sits at the row's right end, as on the post screen
  share: {
    marginLeft: "auto",
  },
  comments: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
  },
}));
