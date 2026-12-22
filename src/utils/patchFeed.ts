import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { Author, FeedComment, FeedCommentPage } from "@/@types";

type AuthorPatch = Pick<
  Author,
  "firstName" | "lastName" | "username" | "avatarUrl" | "style"
>;

const patchAuthorOnRecord = (
  item: unknown,
  authorId: string,
  patch: Partial<AuthorPatch>,
): unknown => {
  if (!item || typeof item !== "object") return item;
  const record = item as { author?: Author };
  if (record.author?.id !== authorId) return item;
  return { ...record, author: { ...record.author, ...patch } };
};

const patchFeedAuthorData = (
  data: unknown,
  authorId: string,
  patch: Partial<AuthorPatch>,
): unknown => {
  if (!data || typeof data !== "object") return data;
  if (!("pages" in data) || !Array.isArray(data.pages)) {
    return patchAuthorOnRecord(data, authorId, patch);
  }
  return {
    ...data,
    pages: data.pages.map((page: { items?: unknown[] | null }) => ({
      ...page,
      items:
        page.items?.map((item) => patchAuthorOnRecord(item, authorId, patch)) ??
        page.items,
    })),
  };
};

// Posts and comments in every loaded feed query for one author.
export function patchFeedAuthor(
  queryClient: QueryClient,
  authorId: string,
  patch: Partial<AuthorPatch>,
) {
  queryClient.setQueriesData({ queryKey: ["feed"] }, (data: unknown) =>
    patchFeedAuthorData(data, authorId, patch),
  );
}

// Patch cached pages and detail queries without refetching every loaded page.
export function patchFeedItem(
  queryClient: QueryClient,
  id: string,
  patch: Record<string, unknown>,
): void {
  const update = (item: unknown) =>
    item && typeof item === "object" && "id" in item && item.id === id
      ? { ...item, ...patch }
      : item;
  queryClient.setQueriesData({ queryKey: ["feed"] }, (data: unknown) => {
    if (
      !data ||
      typeof data !== "object" ||
      !("pages" in data) ||
      !Array.isArray(data.pages)
    ) {
      return update(data);
    }
    return {
      ...data,
      pages: data.pages.map((page: { items?: unknown[] | null }) => ({
        ...page,
        items: page.items?.map(update) ?? page.items,
      })),
    };
  });
}

type CommentPages = InfiniteData<FeedCommentPage>;

const mapCommentPages = (
  queryClient: QueryClient,
  queryKey: string[],
  map: (items: FeedComment[], pageIndex: number) => FeedComment[],
) =>
  queryClient.setQueryData<CommentPages>(
    queryKey,
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page, index) => ({
          ...page,
          items: map(page.items ?? [], index),
        })),
      },
  );

// a sent comment goes in place, not through a refetch, which would move the ones sent a moment ago: a root
// first, where its author sees it, until the next refetch puts it in its place; a reply counts on its root
export function addFeedComment(queryClient: QueryClient, comment: FeedComment) {
  if (!comment.parentId)
    return mapCommentPages(
      queryClient,
      ["feed", "comments", comment.postId],
      (items, index) => (index === 0 ? [comment, ...items] : items),
    );
  return mapCommentPages(
    queryClient,
    ["feed", "comments", comment.postId],
    (items) =>
      items.map((item) =>
        item.id === comment.parentId
          ? { ...item, repliesCount: item.repliesCount + 1 }
          : item,
      ),
  );
}

// a deleted comment leaves the cached lists in place, so comments the student just sent stay first until the
// next refetch; a root with replies stays as a deleted placeholder, as the API keeps it
export function removeFeedComment(
  queryClient: QueryClient,
  comment: FeedComment,
) {
  const mapItems = (
    queryKey: string[],
    map: (item: FeedComment) => FeedComment[],
  ) => mapCommentPages(queryClient, queryKey, (items) => items.flatMap(map));
  const drop = (item: FeedComment) =>
    item.id !== comment.id
      ? [item]
      : item.repliesCount
        ? [{ ...item, deleted: true, content: null, author: undefined }]
        : [];
  if (!comment.parentId)
    return mapItems(["feed", "comments", comment.postId], drop);
  mapItems(["feed", "replies", comment.parentId], drop);
  // its root counts one reply less, and goes once it is a placeholder with none left
  return mapItems(["feed", "comments", comment.postId], (item) =>
    item.id !== comment.parentId
      ? [item]
      : item.deleted && item.repliesCount <= 1
        ? []
        : [{ ...item, repliesCount: item.repliesCount - 1 }],
  );
}
