import type {
  Coordinate,
  MapViewProps,
  Region,
  VisibleRegion,
} from "react-native-better-maps";
import type { Transition } from "react-native-ease";
import type { TFunction } from "i18next";
import type {
  Meetup,
  MeetupBox,
  MeetupCell,
  MeetupFilter,
  MeetupFormValues,
  MeetupChip,
  MeetupMark,
  MeetupPhase,
  MeetupPin,
  MeetupPinKind,
  MeetupPinLook,
  MeetupPoint,
} from "@/@types";
import { defaultEventStart } from "./chat";
import { formatCompactCount } from "./formatCompactCount";

// where the map opens: the centre of Lublin, wide enough to see the universities
export const MEETUP_START_REGION: Region = {
  latitude: 51.2465,
  longitude: 22.5684,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

// Google's map is light on its own: this paints it in the app's dark colours on Android. Apple's follows the
// app's dark theme and ignores the colours
export const MEETUP_MAP_STYLE = JSON.stringify([
  { elementType: "geometry", stylers: [{ color: "#1b1120" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#b9b2c0" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0f0612" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#16291f" }],
  },
  {
    featureType: "landscape.natural",
    elementType: "geometry",
    stylers: [{ color: "#1a1a22" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#382c40" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#55425f" }],
  },
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#2a2030" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#14233d" }],
  },
]);

// how the cover over the loading map fades out: Apple's map reports ready, then takes about half a second more
// to turn from its light look to the dark one
export const MEETUP_MAP_REVEAL: Transition = {
  type: "timing",
  duration: 220,
  delay: 500,
  easing: "easeOut",
};

// what stands at the bottom of the map, a panel or the plus, rises into place as it appears
export const MEETUP_BOTTOM_START = { opacity: 0, translateY: 16 };
export const MEETUP_BOTTOM_SHOWN = { opacity: 1, translateY: 0 };
export const MEETUP_BOTTOM_ENTER: Transition = {
  type: "timing",
  duration: 220,
  easing: "easeOut",
};

// places in total, the author's included, as the API allows them
export const MEETUP_MIN_CAPACITY = 2;
export const MEETUP_MAX_CAPACITY = 20;

// how far ahead a meetup can be, as the API allows it
export const MEETUP_MAX_DAYS = 92;
export const meetupLatestStart = () =>
  new Date(Date.now() + MEETUP_MAX_DAYS * 86_400_000);

// how long a meetup can last, in minutes, as the API allows it
export const MEETUP_MIN_DURATION = 15;
export const MEETUP_MAX_DURATION = 720;

// a count pressed on the map zooms in to this share of the area in view
export const MEETUP_CELL_ZOOM = 0.25;
// starts the id of a count's pin; its place in the list follows
export const MEETUP_CELL_ID = "cell:";

// a new meetup's form: in an hour, for an hour and a half, for 6 people
export const meetupFormDefaults = (): MeetupFormValues => ({
  goal: "",
  point: null,
  place: "",
  startsAt: defaultEventStart(),
  durationMinutes: 90,
  capacity: 6,
});

// listMeetups takes the edges of the visible map; the map reports its centre and span
export const meetupBoxOf = (region: Region): MeetupBox => ({
  minLatitude: Math.max(region.latitude - region.latitudeDelta / 2, -90),
  maxLatitude: Math.min(region.latitude + region.latitudeDelta / 2, 90),
  minLongitude: Math.max(region.longitude - region.longitudeDelta / 2, -180),
  maxLongitude: Math.min(region.longitude + region.longitudeDelta / 2, 180),
});

export const meetupBoxCenter = (box: MeetupBox): MeetupPoint => ({
  latitude: (box.minLatitude + box.maxLatitude) / 2,
  longitude: (box.minLongitude + box.maxLongitude) / 2,
});

// the same edges from the corners of what the map shows right now
export const meetupBoxOfView = (view: VisibleRegion): MeetupBox => {
  const corners = Object.values(view) as Coordinate[];
  const latitudes = corners.map(({ latitude }) => latitude);
  const longitudes = corners.map(({ longitude }) => longitude);
  return {
    minLatitude: Math.min(...latitudes),
    maxLatitude: Math.max(...latitudes),
    minLongitude: Math.min(...longitudes),
    maxLongitude: Math.max(...longitudes),
  };
};

// around a point, far enough to hold what is "nearby"
export const meetupBoxAround = (point: MeetupPoint) =>
  meetupBoxOf({
    ...point,
    latitudeDelta: MEETUP_START_REGION.latitudeDelta,
    longitudeDelta: MEETUP_START_REGION.longitudeDelta,
  });

// the chips over the map
export const MEETUP_FILTERS = [
  ["today", "meetups.today"],
  ["week", "meetups.thisWeek"],
  ["all", "meetups.all"],
] as const satisfies readonly (readonly [MeetupFilter, string])[];

// the title of the empty map under each filter
export const MEETUP_EMPTY_TITLES: Record<MeetupFilter, string> = {
  today: "meetups.emptyToday",
  week: "meetups.emptyWeek",
  all: "meetups.empty",
};

// the pins the first visit explains, as they look on the map
export const MEETUP_LEGEND: readonly (readonly [MeetupPinLook, string])[] = [
  [{ kind: "plain" }, "meetups.legendPlain"],
  [{ kind: "requested" }, "meetups.legendRequested"],
  [{ kind: "joined" }, "meetups.legendJoined"],
  [{ kind: "mine", count: 2 }, "meetups.legendMine"],
  [{ kind: "official" }, "meetups.legendOfficial"],
];

// how far the public point can be from the real place, in metres: the circle on the map
export const MEETUP_AREA_RADIUS = 300;
// the glow around an exact place, in metres
export const MEETUP_SPOT_RADIUS = 70;
// what the map shows around an open meetup, in circle radii: more to the south, where the card covers it
export const MEETUP_CARD_FRAME = { north: 2.2, south: 5 } as const;
const METERS_PER_DEGREE = 111_320;

// the corners the map fits when a card opens, so the circle sits above the card
export const meetupCardFrame = (point: MeetupPoint) => {
  const radius = MEETUP_AREA_RADIUS / METERS_PER_DEGREE;
  return [
    {
      latitude: point.latitude + radius * MEETUP_CARD_FRAME.north,
      longitude: point.longitude,
    },
    {
      latitude: point.latitude - radius * MEETUP_CARD_FRAME.south,
      longitude: point.longitude,
    },
  ];
};

// the same place above the card for a map already closer than that frame, to move there without zooming out;
// undefined when it is farther. The span is the degrees of latitude in view
export const meetupCardCenter = (point: MeetupPoint, span: number) => {
  const { north, south } = MEETUP_CARD_FRAME;
  const total = north + south;
  if (span >= (total * MEETUP_AREA_RADIUS) / METERS_PER_DEGREE) return;
  return {
    latitude: point.latitude - (span * (south - north)) / (2 * total),
    longitude: point.longitude,
  };
};

// pins are pictures and circles are drawn by the map, so neither can read the theme: its colours again, by kind
export const MEETUP_PIN_COLORS: Record<
  MeetupPinKind,
  { fill: string; ink: string }
> = {
  plain: { fill: "#a855f7", ink: "#ffffff" },
  requested: { fill: "#a855f7", ink: "#ffffff" },
  joined: { fill: "#3dd68c", ink: "#0f0612" },
  mine: { fill: "#3dd68c", ink: "#0f0612" },
  official: { fill: "#ffc24d", ink: "#0f0612" },
  over: { fill: "#6f6577", ink: "#ffffff" },
  // the map library's own cluster badge is this blue
  count: { fill: "#2f8cff", ink: "#ffffff" },
};
export const MEETUP_PIN_INK = "#0f0612";
export const MEETUP_PIN_WHITE = "#ffffff";
export const MEETUP_PIN_RED = "#e5484d";
// soft: many areas at once, paler than the one of an open meetup
export const MEETUP_AREA_COLORS = {
  fill: "#a855f738",
  soft: "#a855f726",
  stroke: "#d8b4fe",
};

// a pin's picture, in points: a 44pt circle with room for the badge above it and the label under it
export const MEETUP_PIN = {
  height: 82,
  minWidth: 64,
  centerY: 31,
  radius: 20.5,
  logo: 20,
  labelTop: 59,
  labelHeight: 22,
  // wide enough for a character of the 12pt label
  labelChar: 6.7,
} as const;

// how many pins are drawn into pictures at once: 200 together took 400 MB on Android, in small batches they show late
export const MEETUP_PIN_BATCH = 24;

export const meetupPinWidth = (label = "") =>
  Math.max(
    MEETUP_PIN.minWidth,
    Math.ceil(label.length * MEETUP_PIN.labelChar) + 22,
  );

export const meetupPinKey = ({ kind, label = "", count = 0 }: MeetupPinLook) =>
  `${kind}|${label}|${count}`;

export const meetupPinKind = (
  meetup: Pick<MeetupPin, "official" | "joined"> & {
    mine?: boolean;
    requested?: boolean;
  },
): MeetupPinKind =>
  // the first that is true wins
  (["mine", "joined", "official", "requested"] as const).find(
    (kind) => meetup[kind],
  ) ?? "plain";

// those who go, as far as the student may see: only the organizer before being accepted. An official meetup is
// put on by the team, not by a student who comes
export const meetupPeople = ({ participants, official, author }: Meetup) => {
  if (participants?.length) return participants;
  return official ? [] : [author];
};

// how a meetup's pin looks; only the organizer sees how many ask to join
export const meetupPinLook = (
  pin: MeetupPin,
  label?: string,
): MeetupPinLook => ({
  kind: meetupPinKind(pin),
  label,
  count: pin.mine ? pin.requestCount : undefined,
});

// a loaded meetup as its pin: at the exact place for those who may know it
export const meetupToPin = (meetup: Meetup, myId?: string): MeetupPin => ({
  ...meetup,
  mine: meetup.author.id === myId,
  requested: meetup.requestStatus === "pending",
  latitude: meetup.exactLatitude ?? meetup.latitude,
  longitude: meetup.exactLongitude ?? meetup.longitude,
});

export const isMeetupExact = (pin: MeetupPin) => pin.joined || pin.official;

// around a meetup: a glow at an exact place, else the area it is somewhere in
export const meetupCircle = (
  { id, latitude, longitude }: MeetupPoint & Pick<MeetupPin, "id">,
  kind: MeetupPinKind,
  isExact: boolean,
): NonNullable<MapViewProps["circles"]>[number] => ({
  id,
  center: { latitude, longitude },
  ...(isExact
    ? {
        radius: MEETUP_SPOT_RADIUS,
        fillColor: `${MEETUP_PIN_COLORS[kind].fill}38`,
        strokeColor: "#00000000",
        strokeWidth: 0,
      }
    : {
        radius: MEETUP_AREA_RADIUS,
        fillColor: MEETUP_AREA_COLORS.fill,
        strokeColor: MEETUP_AREA_COLORS.stroke,
        strokeWidth: 2,
      }),
});

const daysUntil = (start: number, now: number) => {
  const day = new Date(start).setHours(0, 0, 0, 0);
  // rounded: a day is 23 or 25 hours long when the clocks change
  return Math.round((day - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
};

// the listMeetups `to` of a filter: the end of today, or of Sunday; the same value all day, so the query key holds
export const meetupFilterTo = (filter: MeetupFilter, now = Date.now()) => {
  if (filter === "all") return undefined;
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  if (filter === "week")
    end.setDate(end.getDate() + ((7 - new Date(now).getDay()) % 7));
  return end.toISOString();
};

export const meetupPhase = (
  meetup: { startsAt: string; endsAt: string; canceledAt?: string | null },
  now = Date.now(),
): MeetupPhase => {
  if (meetup.canceledAt) return "canceled";
  if (Date.parse(meetup.endsAt) <= now) return "ended";
  return Date.parse(meetup.startsAt) <= now ? "live" : "upcoming";
};

export const isMeetupOver = (meetup: Parameters<typeof meetupPhase>[0]) =>
  ["ended", "canceled"].includes(meetupPhase(meetup));

// how many lines of a goal and of a place show before a tap opens the rest
export const MEETUP_TEXT_LINES = 2;

// the chip beside the date, by what is going on with the meetup, else by what the student has to do with it; none for
// their own, whose card has the cancel button, or for one they have not asked to join. "uniezz" is the brand, not a
// key, so t gives it back as it is
export const MEETUP_CHIPS: Partial<
  Record<MeetupPhase | MeetupPinKind, MeetupChip>
> = {
  canceled: { label: "meetups.canceled", color: "error" },
  ended: { label: "meetups.ended", color: "secondary" },
  live: { label: "meetups.live", color: "success" },
  joined: { label: "meetups.joined", color: "success" },
  requested: { label: "meetups.requested", color: "link" },
  official: { label: "uniezz", color: "amber" },
};

const timeOf = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(
    Date.parse(date),
  );

const dayOf = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(
    Date.parse(date),
  );

// the minutes from a meetup's start to the hour picked for its end; an hour at or before the start is the next day's
export const meetupMinutesTo = (start: Date, hour: Date) => {
  const end = new Date(start);
  end.setHours(hour.getHours(), hour.getMinutes(), 0, 0);
  if (end <= start) end.setDate(end.getDate() + 1);
  return Math.round((end.getTime() - start.getTime()) / 60_000);
};

// when a meetup is, on its card: how soon first, then the date and the hours, without the weekday
export const meetupWhen = (
  meetup: { startsAt: string; endsAt: string; canceledAt?: string | null },
  locale: string,
  t: TFunction,
  now = Date.now(),
): { title: string; detail: string } => {
  const hours = `${timeOf(meetup.startsAt, locale)}–${timeOf(meetup.endsAt, locale)}`;
  const phase = meetupPhase(meetup, now);
  if (phase === "live")
    return {
      title: t("meetups.until", { time: timeOf(meetup.endsAt, locale) }),
      detail: t("meetups.startedAt", { time: timeOf(meetup.startsAt, locale) }),
    };
  const date = dayOf(meetup.startsAt, locale);
  if (phase !== "upcoming") return { title: date, detail: hours };
  const start = Date.parse(meetup.startsAt);
  const minutes = Math.ceil((start - now) / 60_000);
  if (minutes < 60)
    return { title: t("meetups.inMinutes", { count: minutes }), detail: hours };
  const days = daysUntil(start, now);
  if (days === 0) return { title: t("meetups.today"), detail: hours };
  if (days === 1) return { title: t("meetups.tomorrow"), detail: hours };
  return {
    title:
      days < 14
        ? t("meetups.inDays", { count: days })
        : t("meetups.inWeeks", { count: Math.floor(days / 7) }),
    detail: `${date}, ${hours}`,
  };
};

// the short text under a pin, the same under every filter: another text is another picture, and the pin blinks
export const meetupPinLabel = (
  startsAt: string,
  locale: string,
  t: TFunction,
  now = Date.now(),
) => {
  const start = Date.parse(startsAt);
  if (start <= now) return t("meetups.now");
  const days = daysUntil(start, now);
  if (days === 0) return `${t("meetups.today")} ${timeOf(startsAt, locale)}`;
  if (days === 1) return t("meetups.tomorrow");
  return days < 14
    ? t("meetups.inDays", { count: days })
    : t("meetups.inWeeksShort", { count: Math.floor(days / 7) });
};

// everything on the map: a pin per meetup, or a count per area when zoomed far out
export const meetupMarks = (
  pins: MeetupPin[],
  cells: MeetupCell[],
  locale: string,
  t: TFunction,
): MeetupMark[] => [
  ...pins.map((pin) => ({
    id: pin.id,
    point: pin,
    look: meetupPinLook(pin, meetupPinLabel(pin.startsAt, locale, t)),
  })),
  ...cells.map((cell, index) => ({
    id: `${MEETUP_CELL_ID}${index}`,
    point: cell,
    look: { kind: "count" as const, label: formatCompactCount(cell.count) },
  })),
];

// a pin that is not at the exact place shows it: the area around it, before the meetup is opened too
export const meetupAreas = (pins: MeetupPin[]) =>
  pins
    .filter((pin) => !isMeetupExact(pin))
    .map((pin) => ({
      ...meetupCircle(pin, "plain", false),
      fillColor: MEETUP_AREA_COLORS.soft,
      strokeWidth: 0,
    }));

// an open meetup is alone on the map: the exact place for those who go, a circle around it for the others.
// Its pin keeps the label: a picture of another size makes the pin blink on iOS
export const openMeetupMarks = (open: MeetupPin, label?: string) => {
  const look = isMeetupOver(open)
    ? { kind: "over" as const }
    : meetupPinLook(open, label);
  const isExact = isMeetupExact(open);
  return {
    marks: isExact ? [{ id: open.id, point: open, look }] : [],
    circles: [meetupCircle(open, look.kind, isExact)],
  };
};

// the three open meetups closest to a point that the student has nothing to do with yet
export const nearestMeetups = (
  pins: MeetupPin[],
  point: MeetupPoint,
  exceptId: string,
) => {
  // a degree of longitude is shorter than one of latitude away from the equator
  const shrink = Math.cos((point.latitude * Math.PI) / 180);
  const distance = (pin: MeetupPin) =>
    Math.hypot(
      pin.latitude - point.latitude,
      (pin.longitude - point.longitude) * shrink,
    );
  return pins
    .filter(
      (pin) =>
        pin.id !== exceptId &&
        !pin.mine &&
        !pin.joined &&
        !pin.requested &&
        pin.participantCount < pin.capacity &&
        meetupPhase(pin) === "upcoming",
    )
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 3);
};

// old enough for meetups on a "2003-05-17" birth date
export const isMeetupAge = (birthDate: string, now = new Date()) => {
  const [year = 0, month = 1, day = 1] = birthDate.split("-").map(Number);
  return new Date(year + 18, month - 1, day) <= now;
};
