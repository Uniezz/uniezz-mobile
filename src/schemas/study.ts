import * as z from "zod";

export const courseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "study.lengthError")
    .max(150, "study.lengthError"),
  // one of the faculties of the student's university, from getUniversities
  facultyId: z.string().min(1, "app.required"),
  difficulty: z.number().int().min(1, "study.difficultyError").max(5),
  description: z
    .string()
    .trim()
    .min(1, "study.descriptionError")
    .max(5000, "study.descriptionError"),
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
