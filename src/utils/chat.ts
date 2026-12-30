import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type { Transition } from "react-native-ease";
import type {
  ApiChatLocation,
  ApiChatMessage,
  ChatContentInput,
  Profile,
  ChatEventAnswer,
  ApiChatStudent,
  ApiConversation,
  ApiReplyPreview,
  ChatDraft,
  ChatReactionEmoji,
  PickedImage,
  WhoCanMessage,
} from "@/@types";
// the files, not the @/api barrel, which imports @/utils back
import { getChatMessageChanges } from "@/api/chat";
import { $api } from "@/api/client";
import { authorName } from "./feed";
import { NO_STYLE } from "./style";

const DAY = 24 * 60 * 60 * 1000;

// conversation list time: clock time today, weekday this week, date before that
export const chatTime = (
  updatedAt: number,
  locale: string,
  now = Date.now(),
) => {
  const date = new Date(updatedAt);
  const today = new Date(now).toDateString() === date.toDateString();
  return new Intl.DateTimeFormat(
    locale,
    today
      ? { hour: "2-digit", minute: "2-digit" }
      : now - updatedAt < 6 * DAY
        ? { weekday: "short" }
        : { month: "short", day: "numeric" },
  ).format(date);
};

// ConversationRow: the width of each block (Pin, Mute, Delete) a swipe on a chat reveals, in design points
export const CONVERSATION_SWIPE_ACTION_WIDTH = 72;

// group settings: the Save bar riding on the keyboard; the focused field scrolls clear of it
export const GROUP_SAVE_BAR_HEIGHT = 72;

// ConnectionAvatar: a match's width, wider than its avatar so the name under it fits, in design points
export const CONNECTION_MATCH_WIDTH = 64;
// ConnectionAvatar: its avatar, UIAvatar's lg size; ConnectionAvatarList lines it up with the chats' avatars
export const CONNECTION_AVATAR_SIZE = 48;

export const isSameDay = (a: number, b: number) =>
  new Date(a).toDateString() === new Date(b).toDateString();

// a message opens a new day in the thread: no older one, or the older one is from another day
export const startsChatDay = (
  message: ApiChatMessage,
  older?: ApiChatMessage,
) =>
  !older ||
  !isSameDay(Date.parse(older.createdAt), Date.parse(message.createdAt));

// a message starts its sender's run: the older one is a system line, from someone else or another day
export const startsChatRun = (
  message: ApiChatMessage,
  older?: ApiChatMessage,
) =>
  !older ||
  older.kind === "system" ||
  older.sender.id !== message.sender.id ||
  !isSameDay(Date.parse(older.createdAt), Date.parse(message.createdAt));

// thread day separator: `todayLabel` for today, otherwise the date
export const chatDay = (
  createdAt: number,
  locale: string,
  todayLabel: string,
  now = Date.now(),
) =>
  isSameDay(createdAt, now)
    ? todayLabel
    : new Intl.DateTimeFormat(locale, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(createdAt);

// the tab badge's text: the count, capped like UIBadge
export const unreadBadge = (count: number) =>
  count > 99 ? "99+" : String(count);

// a bubble grows up to this share of the screen's width, as in Telegram; a photo album fills it
export const CHAT_BUBBLE_WIDTH = 0.8;

// how many photos each row holds, by count, as Telegram lays out an album; the API gives no
// image sizes, so the rows are fixed rather than fitted to each photo's shape
export const CHAT_ALBUM_ROWS: Record<number, number[]> = {
  1: [1],
  2: [2],
  3: [1, 2],
  4: [2, 2],
  5: [2, 3],
};

// the API's limit of images per message
export const MAX_CHAT_PHOTOS = 5;

// a message that failed to send goes back into the composer without losing what was typed since: its
// text first, its photos before the new ones (up to the limit), and its quote unless another was picked
// photos already picked, then new ones not among them, up to the limit
export const mergeChatPhotos = (first: PickedImage[], second: PickedImage[]) =>
  [
    ...first,
    ...second.filter(({ uri }) => !first.some((photo) => photo.uri === uri)),
  ].slice(0, MAX_CHAT_PHOTOS);

export const mergeChatDraft = (
  current: ChatDraft,
  failed: ChatDraft,
): ChatDraft => ({
  text: [failed.text, current.text].filter(Boolean).join("\n"),
  photos: mergeChatPhotos(failed.photos, current.photos),
  replyTo: current.replyTo ?? failed.replyTo,
});

// a draft in the chat list: its text, else its first file's name, else "Photo"
export const chatDraftPreview = (draft: ChatDraft | undefined, t: TFunction) =>
  draft?.text.trim() ||
  draft?.photos.find(({ name }) => name)?.name ||
  (draft?.photos.length ? t("chat.photo") : "");

// "who can message me", narrowest last; it changes only new message requests
export const WHO_CAN_MESSAGE = [
  ["everyone", "chat.whoEveryone"],
  ["university", "chat.whoUniversity"],
  ["matches", "chat.whoMatches"],
] as const satisfies readonly (readonly [WhoCanMessage, string])[];

// the id /chat/[id] opens with, alongside a userId, before a message request creates the conversation
export const DRAFT_CHAT_ID = "draft";

// the thread's loading placeholder: one-line text bubbles, newest last, mine on the right. Message's
// a search match's bubble lights up once the scroll lands (the delay), then holds and fades back
export const MESSAGE_HIGHLIGHT_IN: Transition = {
  type: "timing",
  duration: 150,
  delay: 300,
};
export const MESSAGE_HIGHLIGHT_OUT: Transition = {
  type: "timing",
  duration: 700,
  delay: 600,
};

// 10pt + 8pt paddings around a line of text and its time make a 56pt bubble with a 16pt radius
export const CHAT_SKELETON_BUBBLES = [
  { isMine: false, width: 180 },
  { isMine: false, width: 120 },
  { isMine: true, width: 200 },
  { isMine: false, width: 150 },
  { isMine: true, width: 110 },
  { isMine: true, width: 170 },
];

// a student who still has an account: a deleted one comes without an id and university
export const isActiveChatStudent = (
  student: ApiChatStudent,
): student is ApiChatStudent & { id: string; universityId: string } =>
  student.id !== null && student.universityId !== null;

// a student as chat shows them: their name, or "Deleted account" once they deleted it
export const chatStudentName = (
  student: ApiChatStudent | null | undefined,
  t: TFunction,
) =>
  student?.deleted
    ? t("chat.deletedAccount")
    : authorName(student ?? undefined) || t("apiState.student");

// a direct conversation has no name of its own; it shows the other student's
export const conversationTitle = (
  conversation: Pick<ApiConversation, "name" | "peer">,
  t: TFunction,
) => conversation.name ?? chatStudentName(conversation.peer, t);

// a message's time of day, as the bubble shows it
export const chatMessageTime = (createdAt: string, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(Date.parse(createdAt));

// a message as one line of text: its body, or what stands in for it. A system message names who did
// what from its payload (backend chat/system_message.go): the doer is its sender, and the students it
// was done to come only as ids, so it counts them instead of naming them
type ApiEvent = NonNullable<ApiChatMessage["event"]>;

// the answers to an event, in the order the card shows them
export const CHAT_EVENT_ANSWERS: readonly (readonly [
  ChatEventAnswer,
  string,
])[] = [
  ["going", "chat.eventGoing"],
  ["maybe", "chat.eventMaybe"],
  ["no", "chat.eventNo"],
];

// the event as it reads once the viewer's answer becomes `answer`, before the API answers; null takes
// the answer back
export const answeredEvent = (
  event: ApiEvent,
  answer: ChatEventAnswer | null,
): ApiEvent => {
  const counts = { going: event.going, maybe: event.maybe, no: event.no };
  if (event.myAnswer) counts[event.myAnswer] -= 1;
  if (answer) counts[answer] += 1;
  return { ...event, ...counts, myAnswer: answer };
};

// a live location still moving: the API sets stoppedAt when the sender stops it or its hour is up
export const isLiveChatLocation = (location: ApiChatLocation) =>
  Boolean(location.live && !location.live.stoppedAt);

// the next full hour: "now" is already past by the time the form is sent, and the API refuses it
export const defaultEventStart = () => {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  return start;
};

// a new event's form: the date is the next hour, which the picker shows and the request accepts
export const eventFormDefaults = () => ({
  title: "",
  startsAt: defaultEventStart(),
  place: "",
});

// a poll's bars grow to their share and its percentages slide in as they change
export const POLL_BAR_TRANSITION: Transition = {
  type: "timing",
  duration: 350,
  easing: "easeOut",
};
export const POLL_SHARE_TRANSITION: Transition = {
  type: "timing",
  duration: 220,
  easing: "easeOut",
};

// a new poll starts with two empty options; the API takes up to ten
export const POLL_DEFAULT_VALUES = {
  question: "",
  options: [{ text: "" }, { text: "" }],
  multipleChoice: false,
  anonymous: false,
};
export const MAX_POLL_OPTIONS = 10;

// the shared items a chat shows as cards; an unknown type, added later, shows as the message body
export const CHAT_CARD_TYPES = ["post", "course", "notes"];

// the card a message shows: none when it was deleted or its type is unknown
export const shownChatCard = (message: ApiChatMessage) =>
  message.card &&
  !message.deletedAt &&
  CHAT_CARD_TYPES.includes(message.card.itemType)
    ? message.card
    : undefined;

// an attachment the album shows; anything else is a file, drawn as a row and opened in the system preview.
// One without a type is an image: a backend before chat files, and messages cached from it, send none
export const isChatImage = ({ contentType }: { contentType?: string }) =>
  !contentType || contentType.startsWith("image/");

// a message that is only photos, which a preview marks with a camera
export const isChatPhotoMessage = (message: ApiChatMessage) =>
  message.kind !== "system" &&
  !message.deletedAt &&
  !message.body &&
  !shownChatCard(message) &&
  !message.poll &&
  !message.event &&
  !message.location &&
  Boolean(message.attachments?.length) &&
  (message.attachments ?? []).every(isChatImage);

// the icon a chat list preview puts before its text: a camera for photos, the item's type for a card
export const chatPreviewIcon = (message: ApiChatMessage) => {
  if (isChatPhotoMessage(message)) return "camera" as const;
  const card = shownChatCard(message);
  if (!card) return undefined;
  if (card.itemType === "post") return "newspaper" as const;
  return card.itemType === "course"
    ? ("book-open" as const)
    : ("notebook-pen" as const);
};

export const chatMessageText = (message: ApiChatMessage, t: TFunction) => {
  if (message.deletedAt) return t("chat.deletedMessage");
  const card = shownChatCard(message);
  // the type, not the title: a stream event sends the card without it, as unavailable
  if (card) {
    return t(
      card.itemType === "post"
        ? "chat.postShared"
        : card.itemType === "course"
          ? "chat.courseShared"
          : "chat.notesShared",
    );
  }
  if (message.poll)
    return t("chat.pollPreview", { question: message.poll.question });
  if (message.event)
    return t("chat.eventPreview", { title: message.event.title });
  if (message.location)
    return t(message.location.live ? "chat.liveLocation" : "chat.location");
  if (message.kind !== "system") {
    return (
      message.body ||
      // a file by its name; photos alone as "Shared a photo"
      message.attachments?.find((item) => !isChatImage(item))?.fileName ||
      (message.attachments?.length ? t("chat.photoShared") : "")
    );
  }
  const { event, params } = message.payload as {
    event?: unknown;
    params?: Record<string, unknown>;
  };
  const name = chatStudentName(message.sender, t);
  const title = typeof params?.name === "string" ? params.name : "";
  switch (event) {
    case "group_created":
      return t("chat.systemGroupCreated", { name, title });
    case "renamed":
      return t("chat.systemRenamed", { name, title });
    case "avatar_changed":
      return t("chat.systemAvatarChanged", { name });
    case "avatar_removed":
      return t("chat.systemAvatarRemoved", { name });
    case "description_changed":
      return t("chat.systemDescriptionChanged", { name });
    case "description_removed":
      return t("chat.systemDescriptionRemoved", { name });
    case "member_added":
      return t("chat.systemMemberAdded", {
        name,
        count: Array.isArray(params?.userIds) ? params.userIds.length : 1,
      });
    case "member_removed":
      return t("chat.systemMemberRemoved", { name });
    case "member_left":
      return t("chat.systemMemberLeft", { name });
    // put into a programme's group automatically; the actor is the student who joined
    case "member_joined":
      return t("chat.systemMemberJoined", { name });
    case "connected":
      return t("chat.systemConnected");
    case "owner_changed":
      return t("chat.systemOwnerChanged");
    default:
      return t("chat.systemOther");
  }
};

// chat goes through openapi-react-query, whose query keys are [method, path, init];
// a key with a partial init (or none) matches every query under it
export const chatKeys = {
  conversations: ["get", "/chat/conversations"],
  // every conversation's detail, e.g. to patch the one with a given peer
  conversationDetails: ["get", "/chat/conversations/{id}"],
  conversation: (id: string) => [
    "get",
    "/chat/conversations/{id}",
    { params: { path: { id } } },
  ],
  messages: (id: string) => [
    "get",
    "/chat/conversations/{id}/messages",
    { params: { path: { id } } },
  ],
  members: (id: string) => [
    "get",
    "/chat/conversations/{id}/members",
    { params: { path: { id } } },
  ],
  // who may join a group; any change to a group's members changes it
  memberCandidates: ["get", "/chat/members/candidates"],
  unread: ["get", "/chat/unread"],
  // the others' read position, filled by read.updated events while the app runs
  peerRead: (id: string) => ["chat-peer-read", id],
  // the pages around a search match, outside the thread's key so new messages never land in them
  around: (id: string, aroundId: string) => ["chat", "around", id, aroundId],
};

type MessagePages = InfiniteData<{
  items: ApiChatMessage[] | null;
  nextCursor: string | null;
}>;

// changes one cached message in place, in the thread and in the pages around a search match, e.g. an
// the loaded messages of a thread, each page's list changed by map
const mapMessagePages = (
  data: MessagePages | undefined,
  map: (items: ApiChatMessage[]) => ApiChatMessage[],
) =>
  data && {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items && map(page.items),
    })),
  };

// optimistic vote. Its changeSeq stays, so the catch-up cursor does not move past others' messages
export const updateChatMessage = (
  queryClient: QueryClient,
  conversationId: string,
  messageId: string,
  update: (message: ApiChatMessage) => ApiChatMessage,
) =>
  [
    chatKeys.messages(conversationId),
    ["chat", "around", conversationId],
  ].forEach((queryKey) =>
    queryClient.setQueriesData<MessagePages>({ queryKey }, (data) =>
      mapMessagePages(data, (items) =>
        items.map((message) =>
          message.id === messageId ? update(message) : message,
        ),
      ),
    ),
  );

// a message in the loaded thread (its pages or the jump-to pages), if it is there
export const findChatMessage = (
  queryClient: QueryClient,
  conversationId: string,
  messageId: string,
) =>
  [chatKeys.messages(conversationId), ["chat", "around", conversationId]]
    .flatMap((queryKey) =>
      queryClient.getQueriesData<MessagePages>({ queryKey }),
    )
    .flatMap(
      ([, data]) => data?.pages.flatMap((page) => page.items ?? []) ?? [],
    )
    .find((message) => message.id === messageId);

// a double tap on a message reacts with this one, as in Telegram
export const CHAT_QUICK_REACTION: ChatReactionEmoji = "❤️";
// the reaction picker's emojis, in the API's order
export const CHAT_REACTION_EMOJIS: ChatReactionEmoji[] = [
  "👍",
  "👎",
  "❤️",
  "🔥",
  "😂",
  "😮",
  "😢",
  "🙏",
  "👏",
  "🎉",
  "🤔",
  "💯",
];

// Message: your own reaction presses the bubble in a touch and back, each way this long
export const MESSAGE_BUMP_SCALE = 0.96;
export const MESSAGE_BUMP_TRANSITION: Transition = {
  type: "timing",
  duration: 120,
  easing: "easeOut",
};

// the reactions the app can draw; the API may add emojis an older app skips
export const shownChatReactions = (message?: ApiChatMessage) =>
  (message?.reactions ?? []).filter(({ emoji }) =>
    CHAT_REACTION_EMOJIS.includes(emoji as ChatReactionEmoji),
  );

// the viewer's emoji on a message; undefined before they react
export const myChatReaction = (message: ApiChatMessage) =>
  message.reactions?.find(({ mine }) => mine)?.emoji;

// the reactions as they read once the viewer's emoji becomes `emoji`, before the API answers; null
// takes it back. Most used first, as the API sorts them
export const reactedMessage = (
  message: ApiChatMessage,
  emoji: ChatReactionEmoji | null,
): ApiChatMessage => {
  const reactions = (message.reactions ?? [])
    .map((reaction) =>
      reaction.mine
        ? { ...reaction, count: reaction.count - 1, mine: false }
        : reaction,
    )
    .map((reaction) =>
      reaction.emoji === emoji
        ? { ...reaction, count: reaction.count + 1, mine: true }
        : reaction,
    );
  const isNew =
    emoji && !reactions.some((reaction) => reaction.emoji === emoji);
  return {
    ...message,
    reactions: [
      ...reactions,
      ...(isNew ? [{ emoji, count: 1, mine: true }] : []),
    ]
      .filter(({ count }) => count > 0)
      .sort((a, b) => b.count - a.count),
  };
};

type ApiPoll = NonNullable<ApiChatMessage["poll"]>;

// the poll as it reads once the viewer's choice becomes optionIds, before the API answers; an empty
// choice takes the vote back
export const votedPoll = (poll: ApiPoll, optionIds: number[]): ApiPoll => {
  const before = new Set(poll.myVote ?? []);
  const after = new Set(optionIds);
  return {
    ...poll,
    myVote: optionIds,
    totalVoters:
      poll.totalVoters + (after.size > 0 ? 1 : 0) - (before.size > 0 ? 1 : 0),
    options: (poll.options ?? []).map((option) => ({
      ...option,
      votes:
        option.votes +
        (after.has(option.id) ? 1 : 0) -
        (before.has(option.id) ? 1 : 0),
    })),
  };
};

// whether the cached pages around one search match hold another, so the thread keeps them
export const isInChatAround = (
  queryClient: QueryClient,
  id: string,
  aroundId: string,
  messageId: string,
) =>
  Boolean(
    queryClient
      .getQueryData<MessagePages>(chatKeys.around(id, aroundId))
      ?.pages.some((page) =>
        page.items?.some((message) => message.id === messageId),
      ),
  );

// a message shown before the API stored it (optimistic send): its id is made from the
// Idempotency-Key, which the stored message carries back as clientId
const PENDING_PREFIX = "pending:";
export const isPendingChatMessage = (message: ApiChatMessage) =>
  message.id.startsWith(PENDING_PREFIX);

// pending messages sort below every stored one: seq far past any real one, later sends further
export const pendingChatMessage = ({
  conversationId,
  key,
  text,
  photos,
  sender,
  replyTo,
  content,
}: {
  conversationId: string;
  key: string;
  text: string;
  photos: PickedImage[];
  sender: ApiChatMessage["sender"];
  /** the answered message's quote, shown at once */
  replyTo?: ApiReplyPreview;
  /** a poll or an event, drawn as its card until the stored one replaces it */
  content?: Pick<ApiChatMessage, "kind" | "poll" | "event">;
}): ApiChatMessage => ({
  id: `${PENDING_PREFIX}${key}`,
  clientId: key,
  conversationId,
  seq: 1e15 + Date.now(),
  changeSeq: 0,
  kind: "text",
  body: text || null,
  // the picked photos and files show from the device until the stored message brings their links
  attachments: photos.map(({ uri, mimeType, fileSize, name }) => ({
    mediaId: uri,
    url: uri,
    contentType: mimeType ?? (name ? "application/octet-stream" : "image/jpeg"),
    fileName: name ?? null,
    size: fileSize ?? 0,
    expiresAt: new Date(8.64e15).toISOString(),
  })),
  createdAt: new Date().toISOString(),
  deletedAt: null,
  editedAt: null,
  reactions: [],
  payload: {},
  sender,
  replyTo,
  ...content,
});

// the signed-in student as the sender of a message still on its way
export const pendingChatSender = (
  me: Profile | undefined,
): ApiChatMessage["sender"] => ({
  id: me?.id ?? null,
  firstName: me?.firstName ?? null,
  lastName: me?.lastName ?? null,
  username: me?.username ?? null,
  avatarUrl: me?.avatarUrl ?? null,
  universityId: me?.universityId ?? null,
  roles: me?.roles ?? null,
  roleName: me?.roleName ?? null,
  style: me?.style ?? NO_STYLE,
  deleted: false,
});

// a poll or event as it shows before the API stores it: no votes or answers yet
export const pendingChatContent = (
  content: ChatContentInput,
): Pick<ApiChatMessage, "kind" | "poll" | "event"> | undefined => {
  if (content.poll)
    return {
      kind: "poll",
      poll: {
        question: content.poll.question,
        options: (content.poll.options ?? []).map(({ text }, index) => ({
          id: index + 1,
          text,
          votes: 0,
        })),
        anonymous: content.poll.anonymous ?? false,
        multipleChoice: content.poll.multipleChoice ?? false,
        closed: false,
        closedAt: null,
        closesAt: content.poll.closesAt ?? null,
        myVote: [],
        totalVoters: 0,
        voters: [],
      },
    };
  if (content.event)
    return {
      kind: "event",
      event: {
        title: content.event.title,
        startsAt: content.event.startsAt,
        endsAt: content.event.endsAt ?? null,
        place: content.event.place ?? null,
        canceledAt: null,
        ended: false,
        attendees: [],
        going: 0,
        maybe: 0,
        no: 0,
        myAnswer: null,
      },
    };
  return undefined;
};

// the mutation keys of a vote in a poll and an answer to an event, queued one after another per message
export const chatChoiceKeys = (messageId: string) => [
  ["chat", "poll-vote", messageId],
  ["chat", "event-answer", messageId],
  ["chat", "reaction", messageId],
];

const queuedChoiceCount = (queryClient: QueryClient, messageId: string) =>
  chatChoiceKeys(messageId).reduce(
    (count, mutationKey) => count + queryClient.isMutating({ mutationKey }),
    0,
  );

// a stream event leaves out what only the viewer sees: their reaction, vote and answer, the voters and
// attendees, and the quote of a replied message, a shared card and a forward's author, which the API
// resolves per viewer and sends as unavailable; the cached message keeps them until a fetch brings them
export const withViewerState = (
  event: ApiChatMessage,
  cached: ApiChatMessage,
): ApiChatMessage => {
  const myEmoji = myChatReaction(cached);
  return {
    ...event,
    replyTo:
      event.replyTo && !event.replyTo.available && cached.replyTo
        ? cached.replyTo
        : event.replyTo,
    card:
      event.card && !event.card.available && cached.card
        ? cached.card
        : event.card,
    forward:
      event.forward && !event.forward.available && cached.forward
        ? cached.forward
        : event.forward,
    reactions:
      event.reactions?.map((reaction) => ({
        ...reaction,
        mine: reaction.emoji === myEmoji,
      })) ?? null,
    poll: event.poll && {
      ...event.poll,
      myVote: cached.poll?.myVote ?? event.poll.myVote,
      voters: cached.poll?.voters ?? event.poll.voters,
    },
    event: event.event && {
      ...event.event,
      myAnswer: cached.event?.myAnswer ?? event.event.myAnswer,
      attendees: cached.event?.attendees ?? event.event.attendees,
    },
  };
};

// writes fetched messages into a loaded thread (newest first): a known one is replaced (a pending one
// by its clientId), a newer one joins the first page, and an older one the loaded pages lack stays out
export const mergeChatMessages = (
  queryClient: QueryClient,
  id: string,
  fetched: ApiChatMessage[],
  /** a message whose last queued vote or answer just settled: the server's state applies to it */
  settledId?: string,
  /** from a stream event, which leaves out the viewer's own state: see withViewerState */
  isStreamEvent = false,
) =>
  queryClient.setQueriesData<MessagePages>(
    { queryKey: chatKeys.messages(id) },
    (data) => {
      if (!data || fetched.length === 0) return data;
      const byId = new Map(fetched.map((message) => [message.id, message]));
      const byClientId = new Map(
        fetched.flatMap((message) =>
          message.clientId ? [[message.clientId, message] as const] : [],
        ),
      );
      const loaded = data.pages.flatMap((page) => page.items ?? []);
      const loadedIds = new Set(loaded.map(({ id }) => id));
      const pendingKeys = new Set(
        loaded.filter(isPendingChatMessage).map(({ clientId }) => clientId),
      );
      // the stream can bring the stored message before the send's own response: its pending copy then
      // has nothing left to stand in for
      const storedKeys = new Set(
        loaded
          .filter((message) => !isPendingChatMessage(message))
          .map(({ clientId }) => clientId),
      );
      // pending messages sit above everything, so the newest stored one sets the bar
      const newestSeq =
        loaded.find((message) => !isPendingChatMessage(message))?.seq ?? 0;
      const added = fetched.filter(
        (message) =>
          !loadedIds.has(message.id) &&
          !pendingKeys.has(message.clientId) &&
          !(
            isPendingChatMessage(message) && storedKeys.has(message.clientId)
          ) &&
          (isPendingChatMessage(message) || message.seq > newestSeq),
      );
      const replace = (message: ApiChatMessage) => {
        const stored =
          byId.get(message.id) ??
          (isPendingChatMessage(message) && message.clientId
            ? byClientId.get(message.clientId)
            : undefined);
        if (!stored) return message;
        const fresh = isStreamEvent ? withViewerState(stored, message) : stored;
        // a vote, an answer or a reaction still queued keeps the poll, event or reactions as the
        // student left it, as the follow button does: the server's in-between state would flip it back
        // until the last one lands. Its changeSeq stays too, so the catch-up after the last one fetches
        // it again. The settled one still counts while its catch-up runs (onSettled is awaited), so a
        // tap made during that catch-up keeps it from flipping the chip back
        return queuedChoiceCount(queryClient, message.id) >
          (message.id === settledId ? 1 : 0)
          ? {
              ...fresh,
              poll: message.poll,
              event: message.event,
              reactions: message.reactions,
              changeSeq: message.changeSeq,
            }
          : fresh;
      };
      return {
        ...data,
        pages: data.pages.map((page, index) => {
          const items = (page.items ?? []).map(replace);
          return {
            ...page,
            items:
              index === 0
                ? [...added, ...items].sort((a, b) => b.seq - a.seq)
                : items,
          };
        }),
      };
    },
  );

// a conversation the loaded chat list already holds, e.g. to open it without waiting for the API
export const findCachedConversation = (
  queryClient: QueryClient,
  isMatch: (conversation: ApiConversation) => boolean,
) =>
  queryClient
    .getQueriesData<InfiniteData<{ items: ApiConversation[] | null }>>({
      queryKey: chatKeys.conversations,
    })
    .flatMap(
      ([, data]) => data?.pages.flatMap((page) => page.items ?? []) ?? [],
    )
    .find(isMatch);

// a pending message that failed to send leaves the thread
export const removeChatMessage = (
  queryClient: QueryClient,
  id: string,
  messageId: string,
) =>
  queryClient.setQueriesData<MessagePages>(
    { queryKey: chatKeys.messages(id) },
    (data) =>
      mapMessagePages(data, (items) =>
        items.filter((message) => message.id !== messageId),
      ),
  );

// a thread on screen asks only for what changed since its newest change (changedAfter) instead of
// reloading its pages; one off screen just goes stale, and a failed catch-up falls back to a reload
export const catchUpChatThread = async (
  queryClient: QueryClient,
  id: string,
  /** see mergeChatMessages */
  settledId?: string,
) => {
  const queryKey = chatKeys.messages(id);
  const queries = queryClient.getQueryCache().findAll({ queryKey });
  if (!queries.some((query) => query.isActive())) {
    return queryClient.invalidateQueries({ queryKey, refetchType: "none" });
  }
  const changeSeqs = queryClient
    .getQueriesData<MessagePages>({ queryKey })
    .flatMap(([, data]) =>
      (data?.pages ?? []).flatMap((page) =>
        (page.items ?? []).map(({ changeSeq }) => changeSeq),
      ),
    );
  try {
    const changes = await getChatMessageChanges(id, Math.max(0, ...changeSeqs));
    mergeChatMessages(queryClient, id, changes, settledId);
  } catch {
    return queryClient.invalidateQueries({ queryKey });
  }
};

// a chat the student closed keeps only its newest page: the older ones they scrolled through leave
// memory, and opening it again refetches one page instead of every one. Its freshness stays as it was.
// The catch-up cursor can only drop with it, which fetches a few changes again but never skips one
export const trimChatThread = (queryClient: QueryClient, id: string) => {
  for (const [queryKey, data] of queryClient.getQueriesData<MessagePages>({
    queryKey: chatKeys.messages(id),
  })) {
    if (!data || data.pages.length <= 1) continue;
    queryClient.setQueryData<MessagePages>(
      queryKey,
      {
        pages: data.pages.slice(0, 1),
        pageParams: data.pageParams.slice(0, 1),
      },
      { updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt },
    );
  }
};

// the student and someone else both wrote in this chat today: a good moment to ask for the store rating
export const isLiveChat = (
  queryClient: QueryClient,
  id: string,
  now = Date.now(),
) => {
  const me = queryClient.getQueryData<Profile>(["profile", "me"]);
  const today = queryClient
    .getQueriesData<MessagePages>({ queryKey: chatKeys.messages(id) })
    .flatMap(
      ([, data]) => data?.pages.flatMap((page) => page.items ?? []) ?? [],
    )
    .filter(
      ({ kind, createdAt }) =>
        kind !== "system" && isSameDay(Date.parse(createdAt), now),
    );
  return (
    today.some(({ sender }) => sender.id === me?.id) &&
    today.some(({ sender }) => sender.id !== me?.id)
  );
};

// a photo failed to load: when its link has expired, the message is fetched again with fresh links.
// fetchQuery runs one request for several photos of the same message failing at once
export const refreshChatPhotos = async (
  queryClient: QueryClient,
  message: ApiChatMessage,
) => {
  const isExpired = (message.attachments ?? []).some(
    ({ expiresAt }) => Date.parse(expiresAt) <= Date.now(),
  );
  if (!isExpired) return;
  const fresh = await queryClient.fetchQuery(
    $api.queryOptions("get", "/chat/messages/{id}", {
      params: { path: { id: message.id } },
    }),
  );
  mergeChatMessages(queryClient, message.conversationId, [fresh]);
};

// something in a conversation changed: its thread catches up on the changes, everything else cached
// about it, the list and the badge go stale, and only what is on screen refetches
export const refetchChatConversation = (queryClient: QueryClient, id: string) =>
  Promise.all([
    catchUpChatThread(queryClient, id),
    ...[
      chatKeys.conversation(id),
      chatKeys.members(id),
      chatKeys.memberCandidates,
      chatKeys.conversations,
      chatKeys.unread,
    ].map((queryKey) =>
      // a request already on its way is left to finish instead of being cancelled and started again
      queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false }),
    ),
  ]);

// a left or removed conversation: its cache goes, the list and the badge refetch
export const forgetChatConversation = (
  queryClient: QueryClient,
  id: string,
) => {
  for (const queryKey of [
    chatKeys.conversation(id),
    chatKeys.messages(id),
    chatKeys.members(id),
  ]) {
    queryClient.removeQueries({ queryKey });
  }
  return Promise.all(
    [chatKeys.conversations, chatKeys.unread].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );
};

// the quote of a message being answered, as the API sends it (the first 100 characters); a deleted one
// is unavailable
export const chatReplyPreview = (message: ApiChatMessage): ApiReplyPreview =>
  message.deletedAt
    ? { id: message.id, available: false, body: null, kind: null }
    : {
        id: message.id,
        available: true,
        body: message.body?.slice(0, 100) ?? null,
        kind: message.kind,
        sender: message.sender,
      };

// Message: how far a bubble is swiped to the left before it answers, in points
export const MESSAGE_REPLY_SWIPE = 60;

// ChatThread: how far a finger moves left before the reply swipe takes a message, and right or up and
// down before it lets go, so the scroll and iOS swipe-back keep theirs
export const MESSAGE_SWIPE_START = 10;

// ChatThread: the longest pause between the two taps of a double tap, in milliseconds; a single tap
// on a row waits this long before it closes the keyboard
export const MESSAGE_DOUBLE_TAP_DELAY = 250;

// ChatThread: of the messages a touch can hold (stored, not deleted, not a system line: Message), those
// the double tap reacts to: not polls, events or locations, whose buttons cover the bubble
export const canDoubleTapChatMessage = (message: ApiChatMessage) =>
  !message.poll && !message.event && !message.location;

// the API edits the text of plain text messages only: not forwarded ones, polls, events, locations or
// cards
export const canEditChatMessage = (message: ApiChatMessage) =>
  !message.deletedAt && message.kind === "text" && !message.forward;

// the API forwards text with its images, a card or a location; not polls, events or system lines
export const canForwardChatMessage = (message: ApiChatMessage) =>
  !message.deletedAt &&
  message.kind !== "system" &&
  !message.poll &&
  !message.event;

// onboarding's first message: how many rows stand in while the suggested students load
export const SUGGESTED_STUDENT_COUNT = 5;
// a suggested student's card takes this part of the screen's width, so both neighbours show at the edges
export const GREET_CARD_WIDTH = 0.76;

// the messages offered over the field until the student writes first: to someone new, and in answer to them
export const CHAT_STARTERS = [
  "chat.starters.hi",
  "chat.greeting",
  "chat.starters.weekend",
] as const;
export const CHAT_REPLY_STARTERS = [
  "chat.starters.replyHowAreYou",
  "chat.starters.replyHi",
  "chat.starters.replyAboutYou",
] as const;

// at most this often a launch opens the page with students to write to (src/store/greetPromptStore.ts)
export const GREET_PROMPT_INTERVAL = 3 * 24 * 60 * 60_000;
