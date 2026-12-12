import * as z from "zod";
import { countChars } from "@/utils/text";

export const faqProposalSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "faq.questionError")
    .refine((text) => countChars(text) <= 200, "faq.questionError"),
  answer: z
    .string()
    .trim()
    .min(1, "faq.answerError")
    .refine((text) => countChars(text) <= 2000, "faq.answerError"),
});
