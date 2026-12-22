import * as z from "zod";
import { MAX_HUE } from "@/utils/style";
import { countChars } from "@/utils/text";

export const postTagsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .refine((text) => countChars(text) <= 30),
  )
  .max(10);

const postFields = {
  title: z
    .string()
    .trim()
    .refine((text) => countChars(text) >= 3, "postComposer.titleLength")
    .refine((text) => countChars(text) <= 150),
  content: z
    .string()
    .trim()
    .refine((text) => countChars(text) >= 10, "postComposer.detailsLength")
    .refine((text) => countChars(text) <= 5000),
  tags: postTagsSchema,
};

export const newPostSchema = z
  .object({
    ...postFields,
    type: z.enum(["question", "announcement", "event"]),
    audience: z.enum(["all", "university"]),
    eventDate: z.date().nullable(),
    photos: z
      .array(
        z.object({
          uri: z.string(),
          mimeType: z.string().nullish(),
          fileSize: z.number().nullish(),
        }),
      )
      .max(10, "postComposer.photosError"),
    frameHue: z.number().int().min(0).max(MAX_HUE).nullable(),
  })
  .refine((post) => post.type !== "event" || post.eventDate !== null, {
    path: ["eventDate"],
    message: "app.required",
  });

export const editPostSchema = z.object(postFields);

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1)
    .refine((text) => countChars(text) <= 1000),
});

export const feedFiltersSchema = z.object({
  type: z.enum(["all", "announcement", "question", "event"]),
  university: z.string().nullable(),
  date: z.enum(["any", "today", "week", "month"]),
});
