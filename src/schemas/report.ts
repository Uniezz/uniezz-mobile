import * as z from "zod";
import { countChars } from "@/utils/text";

export const reportSchema = z.object({
  reason: z.enum([
    "spam",
    "harassment",
    "inappropriate",
    "hate_speech",
    "other",
  ]),
  details: z
    .string()
    .trim()
    .refine((text) => countChars(text) <= 1000, "report.detailsError"),
});
