/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import type { ApiChatMessage, ApiConversation } from "../src/@types";

process.env.EXPO_PUBLIC_API_URL = "https://api.test";
process.env.EXPO_PUBLIC_PROJECT_TOKEN = "phc_test";

const { applyChatMessageEvent } = await import("../src/utils/chatEvents");
const { chatKeys } = await import("../src/utils/chat");

const setup = (lastSeq: number, unreadCount: number) => {
  const queryClient = new QueryClient();
  queryClient.setQueryData([...chatKeys.conversations, {}], {
    pages: [
      {
        items: [
          { id: "c", changeSeq: 1, lastSeq, lastReadSeq: 0, unreadCount },
        ] as ApiConversation[],
        nextCursor: null,
      },
    ],
    pageParams: [undefined],
  });
  queryClient.setQueryData(chatKeys.unread, {
    totalUnread: unreadCount,
    unreadConversations: unreadCount ? 1 : 0,
  });
  return queryClient;
};
const message = (seq: number) =>
  ({
    id: `m${seq}`,
    seq,
    kind: "text",
    sender: { id: "peer" },
  }) as ApiChatMessage;
const unread = (queryClient: QueryClient) => ({
  row: queryClient.getQueriesData<{ pages: { items: ApiConversation[] }[] }>({
    queryKey: chatKeys.conversations,
  })[0]?.[1]?.pages[0]?.items[0]?.unreadCount,
  badge: queryClient.getQueryData<{ totalUnread: number }>(chatKeys.unread)
    ?.totalUnread,
});

test("a new message from someone else counts as unread once", () => {
  const queryClient = setup(41, 0);
  applyChatMessageEvent(queryClient, "c", 2, message(42), true, "me");
  assert.deepEqual(unread(queryClient), { row: 1, badge: 1 });
});

test("a message the fetched list already holds is not counted again", () => {
  const queryClient = setup(42, 1);
  applyChatMessageEvent(queryClient, "c", 2, message(42), true, "me");
  assert.deepEqual(unread(queryClient), { row: 1, badge: 1 });
});

test("a reply's quote from the stream is filled from the loaded thread", async () => {
  const { fillChatReplyPreview } = await import("../src/utils/chatEvents");
  const queryClient = new QueryClient();
  const original = {
    ...message(5),
    body: "the answered text",
    deletedAt: null,
  } as ApiChatMessage;
  const reply = {
    ...message(6),
    replyTo: { id: original.id, available: false, body: null, kind: null },
  } as ApiChatMessage;
  queryClient.setQueryData([...chatKeys.messages("c"), {}], {
    pages: [{ items: [reply, original], nextCursor: null }],
    pageParams: [undefined],
  });
  await fillChatReplyPreview(queryClient, "c", reply);
  const filled = queryClient
    .getQueriesData<{ pages: { items: ApiChatMessage[] }[] }>({
      queryKey: chatKeys.messages("c"),
    })[0]?.[1]
    ?.pages[0]?.items.find(({ id }) => id === reply.id);
  assert.equal(filled?.replyTo?.available, true);
  assert.equal(filled?.replyTo?.body, "the answered text");
});

test("an answer accepts a message request, whoever sent it", () => {
  for (const [incoming, sender, status] of [
    [true, "me", "approved"],
    [false, "peer", "approved"],
    [false, "me", "pending"],
  ] as const) {
    const queryClient = new QueryClient();
    queryClient.setQueryData([...chatKeys.conversations, {}], {
      pages: [
        { items: [{ id: "c", lastSeq: 0, status: "pending", incoming }] },
      ],
      pageParams: [undefined],
    });
    const [key] = queryClient
      .getQueriesData({ queryKey: chatKeys.conversations })
      .map(([queryKey]) => queryKey);
    applyChatMessageEvent(
      queryClient,
      "c",
      2,
      { ...message(1), sender: { id: sender } } as ApiChatMessage,
      true,
      "me",
    );
    assert.equal(
      queryClient.getQueryData<{ pages: { items: ApiConversation[] }[] }>(key!)
        ?.pages[0]?.items[0]?.status,
      status,
    );
  }
});
