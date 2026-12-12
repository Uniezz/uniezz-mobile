import * as z from "zod";
import { countChars } from "@/utils/text";
// a file, not the @/utils barrel: utils imports @/schemas back, so the barrel cycles
import { isThreadSearchValid } from "@/utils/search";

const groupName = z
  .string()
  .trim()
  .min(1, "app.required")
  .refine((text) => countChars(text) <= 80);

export const createGroupSchema = z.object({
  groupName,
  members: z.array(z.string()).min(2, "app.minimumMembers"),
});

// adding people to an existing group: the name is not edited there, and one person is enough
export const addGroupMembersSchema = z.object({
  groupName: z.string(),
  members: z.array(z.string()).min(1, "app.required"),
});

// group settings: the API strips HTML, then takes up to 500 characters; empty removes the description
export const groupSettingsSchema = z.object({
  groupName,
  description: z
    .string()
    .trim()
    .refine((text) => countChars(text) <= 500),
});

// a search in one chat; an empty one shows the whole thread again
export const chatSearchSchema = z.object({
  search: z
    .string()
    .refine(
      (value) => !value.trim() || isThreadSearchValid(value),
      "chat.searchRules",
    ),
});

// a message needs text or at least one photo or file; the API takes up to 5 of them
export const messageSchema = z
  .object({
    text: z
      .string()
      .trim()
      .refine((text) => countChars(text) <= 2000),
    photos: z
      .array(
        z.object({
          uri: z.string(),
          mimeType: z.string().nullish(),
          fileSize: z.number().nullish(),
          name: z.string().optional(),
        }),
      )
      .max(5),
  })
  .refine(({ text, photos }) => text.length > 0 || photos.length > 0, {
    path: ["text"],
    message: "app.required",
  });

// the API's poll: a question of up to 300 characters and 2 to 10 options of up to 100
export const pollSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "app.required")
    .refine((text) => countChars(text) <= 300, "chat.pollTooLong"),
  options: z
    .array(
      z.object({
        text: z
          .string()
          .trim()
          .min(1, "app.required")
          .refine((text) => countChars(text) <= 100, "chat.pollTooLong"),
      }),
    )
    .min(2)
    .max(10),
  multipleChoice: z.boolean(),
  anonymous: z.boolean(),
});

// the API's event: a title and place of up to 100 characters and a start in the future
export const eventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "app.required")
    .refine((text) => countChars(text) <= 100, "chat.pollTooLong"),
  startsAt: z
    .date()
    .nullable()
    .refine((date) => date !== null && date > new Date(), "chat.eventInPast"),
  place: z
    .string()
    .trim()
    .refine((text) => countChars(text) <= 100, "chat.pollTooLong"),
});
