import * as z from "zod";
// a file, not the @/utils barrel: utils imports @/schemas back, so the barrel cycles
import { toSearchQuery } from "@/utils/search";

// a search in a list: short words are dropped, but at least one word of 3+ letters must remain;
// an empty one shows the whole list again
export const listSearchSchema = z.object({
  search: z
    .string()
    .refine(
      (value) => !value.trim() || Boolean(toSearchQuery(value)),
      "chat.searchMinLength",
    ),
});
