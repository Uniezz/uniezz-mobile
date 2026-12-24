import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { ApiFeedPost } from "@/@types";
import { useFeedLike, useStudentGate } from "@/hooks";
import { Icon, UILinkText, UIPressable, UIText, UIUniversityLogo } from "@/ui";
import {
  formatCompactCount,
  LIKE_BURST_HOLD_MS,
  LIKE_BURST_SIZE,
  postDate,
  POST_CAPTION_CHARS,
  POST_CAPTION_LINES,
  POST_COVER_TITLE_LINES,
  UNIVERSITY_SHORT_NAMES,
} from "@/utils";
import { LikeButton } from "./LikeButton";
import { PostEventBadge } from "./PostEventBadge";
import { PostMedia } from "./PostMedia";
import { PostTag } from "./PostTag";
import { SaveButton } from "./SaveButton";

type PostCardProps = {
  post: ApiFeedPost;
  /** Send to chat, beside Save; left out while chat is off */
  onSharePress?: () => void;
  /** opens who liked the post */
  onLikesPress: () => void;
};

// the full post on its own screen, as on Instagram: the photos in a square across the screen (or the
// title on a square of colour when there are none), the actions, then the text. The author is in the
// screen's header
export const PostCard = ({
  post,
  onSharePress,
  onLikesPress,
}: PostCardProps) => {
  const { t, i18n } = useTranslation();
  const eventDate =
    post.type === "event" && post.eventDate
      ? postDate(post, i18n.resolvedLanguage ?? "en")
      : "";
  const [isExpanded, setIsExpanded] = useState(false);
  // shortcut: guessed from length and line breaks, not measured; can miss on very narrow or wide screens
  const isLong =
    (post.content?.length ?? 0) > POST_CAPTION_CHARS ||
    (post.content?.split("\n").length ?? 0) > POST_CAPTION_LINES;
  const hasMedia = Boolean(post.mediaUrls?.length);

  const { mutate: setLike } = useFeedLike(post.id);
  const studentGate = useStudentGate();
  const burst = useSharedValue(0);
  const burstStyle = useAnimatedStyle(() => ({
    opacity: Math.min(burst.get(), 1),
    transform: [{ scale: burst.get() }],
  }));

  // a double tap on the cover or photos does what the like button does; a like pops a big heart over it
  const handleDoubleTap = () => {
    if (studentGate()) return;
    if (!post.likedByMe) {
      burst.set(
        withSequence(
          // timings, not a spring: a spring's settling tail kept the heart up for a second
          withTiming(1.2, { duration: 110 }),
          withTiming(1, { duration: 70 }),
          withDelay(LIKE_BURST_HOLD_MS, withTiming(0, { duration: 120 })),
        ),
      );
    }
    setLike({
      kind: "post",
      liked: !post.likedByMe,
      likesCount: post.likesCount,
    });
  };
  const coverDoubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .runOnJS(true)
    .onEnd(handleDoubleTap);

  const handleTogglePress = () => setIsExpanded((expanded) => !expanded);
  const tags = post.tags?.length ? (
    <View style={styles.tags}>
      {post.tags.map((tag) => (
        <PostTag key={tag} tag={tag} />
      ))}
    </View>
  ) : null;

  return (
    <View style={styles.post}>
      <View>
        {post.mediaUrls?.length ? (
          <PostMedia urls={post.mediaUrls} onDoubleTap={handleDoubleTap} />
        ) : (
          // the same square as photos; a long title shrinks to fit
          <GestureDetector gesture={coverDoubleTap}>
            <View style={styles.textCover}>
              <UIText
                weight="bold"
                numberOfLines={POST_COVER_TITLE_LINES}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
                style={styles.coverTitle}
              >
                {post.title}
              </UIText>
            </View>
          </GestureDetector>
        )}
        {eventDate ? (
          <View pointerEvents="none" style={styles.eventBadge}>
            <PostEventBadge date={eventDate} />
          </View>
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
          <Icon
            name="heart-filled"
            size={LIKE_BURST_SIZE}
            uniProps={(theme) => ({ color: theme.colors.red })}
          />
        </Animated.View>
      </View>
      <View style={styles.actions}>
        <LikeButton
          id={post.id}
          kind="post"
          liked={post.likedByMe}
          count={post.likesCount}
          onCountPress={onLikesPress}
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
        <SaveButton id={post.id} saved={post.savedByMe} />
        <View style={styles.grow} />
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
      </View>
      <View style={styles.caption}>
        {hasMedia ? (
          <UIText weight="bold" style={styles.title}>
            {post.title}
          </UIText>
        ) : null}
        {post.content ? (
          <View>
            <UILinkText
              size="rg"
              color="soft"
              numberOfLines={isExpanded ? undefined : POST_CAPTION_LINES}
              onPress={isLong ? handleTogglePress : undefined}
              style={styles.body}
            >
              {post.content}
            </UILinkText>
            {isLong ? (
              <UIPressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={handleTogglePress}
              >
                <UIText size="rg" weight="semibold" color="link">
                  {t(isExpanded ? "feed.less" : "feed.more")}
                </UIText>
              </UIPressable>
            ) : null}
          </View>
        ) : null}
        {tags}
        {/* who the post is for: everyone, or one university by its logo and short code */}
        <View style={styles.row}>
          {post.university === "all" ? (
            <Icon
              name="users"
              size={14}
              uniProps={(theme) => ({ color: theme.colors.iconMuted })}
            />
          ) : (
            <UIUniversityLogo id={post.university} size="xxs" />
          )}
          <UIText size="xs" color="secondary">
            {post.university === "all"
              ? t("feed.allStudents")
              : (UNIVERSITY_SHORT_NAMES[post.university] ??
                post.university.toUpperCase())}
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
  // the photo square's place for a post without photos: across the screen, as tall as wide
  textCover: {
    height: rt.screen.width,
    marginHorizontal: -theme.s(16),
    paddingHorizontal: theme.s(26),
    paddingVertical: theme.vs(28),
    justifyContent: "center",
    backgroundColor: theme.colors.purpleOnInk,
  },
  // 12pt into the photos' top left corner; the photos reach 16pt past the content's inset
  eventBadge: {
    position: "absolute",
    top: theme.vs(12),
    left: theme.s(12) - theme.s(16),
  },
  burst: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  coverTitle: {
    textAlign: "center",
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
