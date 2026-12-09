import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ApiSharedPost } from "@/@types";
import { AuthorRow } from "@/components/feed";
import { Icon, UIImage, UIText } from "@/ui";
import { formatCompactCount, postDate } from "@/utils";

type SharedPostCardProps = {
  post: ApiSharedPost;
  itemId: string;
  title: string | null;
  imageUrl: string | null;
};

// a post shared into a chat: its photo across the top with the author on it, else the author and date,
// then the title and its likes and comments
export const SharedPostCard = ({
  post,
  itemId,
  title,
  imageUrl,
}: SharedPostCardProps) => {
  const { t, i18n } = useTranslation();
  const createdAt = postDate(
    { eventDate: null, createdAt: post.createdAt },
    i18n.resolvedLanguage ?? "en",
  );

  return (
    <>
      {imageUrl ? (
        <View style={styles.image}>
          <UIImage
            // presigned: the item id keeps the cached image across fresh links
            source={{ uri: imageUrl, cacheKey: itemId }}
            fallback={undefined}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
          <AuthorRow
            author={post.author}
            inline
            nameOnly
            style={styles.author}
          />
        </View>
      ) : null}
      <View style={styles.body(Boolean(imageUrl))}>
        {imageUrl ? null : (
          // the date under the name: on one line in a narrow bubble the name shrank away
          <AuthorRow author={post.author} meta={createdAt} />
        )}
        <UIText weight="semibold" numberOfLines={3}>
          {title}
        </UIText>
        <View style={styles.counts}>
          <View
            accessible
            accessibilityLabel={t("feed.likesCount", {
              count: post.likesCount,
            })}
            style={styles.count}
          >
            <Icon
              name="heart"
              size={14}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
            <UIText size="sm" weight="semibold" color="secondary">
              {formatCompactCount(post.likesCount)}
            </UIText>
          </View>
          <View
            accessible
            accessibilityLabel={t("feed.commentsCount", {
              count: post.commentsCount,
            })}
            style={styles.count}
          >
            <Icon
              name="message-circle"
              size={14}
              uniProps={(theme) => ({ color: theme.colors.white60 })}
            />
            <UIText size="sm" weight="semibold" color="secondary">
              {formatCompactCount(post.commentsCount)}
            </UIText>
          </View>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create((theme) => ({
  image: {
    aspectRatio: 1,
  },
  // the author as a chip on the photo's corner
  author: {
    position: "absolute",
    left: theme.s(10),
    bottom: theme.vs(10),
    // the photo's width less the chip's corner inset on both sides: a long name shrinks
    maxWidth: theme.s(220),
    paddingVertical: theme.vs(3),
    paddingLeft: theme.s(3),
    paddingRight: theme.s(9),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.ink70,
  },
  // at a text bubble's insets
  // with no picture above, the text keeps a text bubble's top inset
  body: (underPicture: boolean) => ({
    paddingTop: theme.vs(underPicture ? 2 : 10),
    paddingHorizontal: theme.s(14),
    gap: theme.vs(8),
  }),
  counts: {
    flexDirection: "row",
    gap: theme.s(12),
  },
  count: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
}));
