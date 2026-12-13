import * as z from "zod";
import { countChars } from "@/utils/text";

export const courseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "study.lengthError")
    .refine((text) => countChars(text) <= 150, "study.lengthError"),
  // one of the faculties of the student's university, from getUniversities
  facultyId: z.string().min(1, "app.required"),
  difficulty: z.number().int().min(1, "study.difficultyError").max(5),
  description: z
    .string()
    .trim()
    .min(1, "study.descriptionError")
    .refine((text) => countChars(text) <= 5000, "study.descriptionError"),
  materials: z
    .array(
      z.object({
        uri: z.string(),
        name: z.string(),
        mimeType: z.string().nullish(),
        fileSize: z.number().nullish(),
      }),
    )
    .max(10, "study.materialsHint"),
  materialType: z.enum(["exam", "colloquium", "lab", "notes"]),
});

// files added to an existing course: at least one, with one type for all of them
export const courseFilesSchema = courseSchema
  .pick({ materials: true, materialType: true })
  .extend({
    materials: courseSchema.shape.materials.min(1, "study.materialsHint"),
  });
