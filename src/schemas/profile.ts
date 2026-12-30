import * as z from "zod";
import { countChars } from "@/utils/text";
// a file, not the @/utils barrel: utils imports @/schemas back, so the barrel cycles
import { splitInterests } from "@/utils/profile";
import {
  NAME_PATTERN,
  RESERVED_USERNAMES,
  USERNAME_FORMAT_ERROR,
  USERNAME_PATTERN,
} from "@/utils/username";

export const personalDetailsSchema = z.object({
  // optional: a student without a name shows as their @username; an empty string clears a saved one
  firstName: z
    .string()
    .trim()
    .regex(NAME_PATTERN, "students.nameError")
    .refine((text) => countChars(text) <= 100),
  lastName: z
    .string()
    .trim()
    .regex(NAME_PATTERN, "students.nameError")
    .refine((text) => countChars(text) <= 100),
  bio: z
    .string()
    .trim()
    .refine((text) => countChars(text) <= 500, "students.bioError"),
  interests: z.string().refine((value) => {
    const items = splitInterests(value);
    return items.length <= 10 && items.every((item) => item.length <= 30);
  }, "students.interestsError"),
  gender: z.enum(["male", "female"]).nullable(),
  // an empty string clears the saved song; anything else must be an http(s) link
  songUrl: z
    .string()
    .trim()
    .max(500, "students.songUrlError")
    .refine(
      (value) =>
        value === "" ||
        (z.url().safeParse(value).success && /^https?:\/\//i.test(value)),
      "students.songUrlError",
    ),
});

const username = z
  .string()
  .trim()
  .regex(USERNAME_PATTERN, USERNAME_FORMAT_ERROR)
  .refine(
    (value) => !RESERVED_USERNAMES.includes(value),
    "onboarding.usernameReserved",
  );

export const usernameSchema = z.object({ username });

// settings may stay without a username (one reset by a moderator mid-session), so the other fields still save
export const profileDetailsSchema = personalDetailsSchema.extend({
  username: z.literal("").or(username),
});

export const programmeSchema = z.object({
  // picked from the catalogue of the student's university; its name, faculty and level come with it
  programmeId: z.string().min(1, "app.required"),
  yearOfStudy: z.number().int().min(1).max(10).nullable(),
  modeOfStudies: z.enum(["full_time", "part_time"]).nullable(),
  status: z.enum(["active", "graduated", "suspended", "cancelled"]),
});
