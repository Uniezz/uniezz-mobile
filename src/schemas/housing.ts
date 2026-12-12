import * as z from "zod";
import { countChars } from "@/utils/text";

// a dorm review needs its stars; the text is optional, up to 1000 characters
export const dormReviewSchema = z.object({
  rating: z.number().int().min(1, "housing.ratingRequired").max(5),
  content: z
    .string()
    .trim()
    .refine((text) => countChars(text) <= 1000),
});
