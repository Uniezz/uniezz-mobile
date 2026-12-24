import * as z from "zod";
import {
  MEETUP_MAX_CAPACITY,
  MEETUP_MIN_CAPACITY,
  meetupLatestStart,
} from "@/utils/meetups";
import { countChars } from "@/utils/text";

const shortText = z
  .string()
  .trim()
  .min(1, "app.required")
  .refine((text) => countChars(text) <= 100, "meetups.tooLong");

// a new meetup: what for, where exactly, in words, when, how long and for how many
export const meetupSchema = z.object({
  goal: shortText,
  point: z.object({ latitude: z.number(), longitude: z.number() }).nullable(),
  place: shortText,
  startsAt: z
    .date()
    .nullable()
    .refine((date) => date !== null && date > new Date(), "chat.eventInPast")
    .refine((date) => !date || date <= meetupLatestStart(), "meetups.tooFar"),
  durationMinutes: z.number().int().min(15).max(720),
  capacity: z.number().int().min(MEETUP_MIN_CAPACITY).max(MEETUP_MAX_CAPACITY),
});
