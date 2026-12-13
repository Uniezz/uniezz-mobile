import type { PickedFile } from "./media";
import type { components, operations } from "./schema";

export type Course = components["schemas"]["Course"];
export type CourseComment = components["schemas"]["CourseComment"];
// list items: a guest gets no author or link, a signed-in student always does
export type CourseFile = components["schemas"]["CourseFileSummary"];
export type CourseFileType = CourseFile["type"];
export type Professor = components["schemas"]["Professor"];
export type ProfessorReview = components["schemas"]["ProfessorReview"];
// what a course comment and a professor review share: both anonymous, shown the same way
export type AnonymousComment = Pick<
  CourseComment,
  "id" | "content" | "createdAt" | "isMine"
>;
export type CreateCourseInput = components["schemas"]["CreateCourseInputBody"];
export type CourseFilters = Omit<
  NonNullable<operations["listCourses"]["parameters"]["query"]>,
  "cursor" | "limit"
>;
export type StudyFileFilters = Omit<
  NonNullable<operations["searchFiles"]["parameters"]["query"]>,
  "cursor" | "limit"
>;
export type UpdateCourseInput = components["schemas"]["UpdateCourseInputBody"];
export type AddCourseFileInput =
  components["schemas"]["AddCourseFileInputBody"];
export type CourseFormValues = Omit<
  CreateCourseInput,
  "description" | "confirmNew"
> & {
  description: string;
  /** create only: uploaded and attached once the course exists */
  materials: PickedFile[];
  materialType: CourseFileType;
};

// the add-files sheet on a course page
export type CourseFilesValues = Pick<
  CourseFormValues,
  "materials" | "materialType"
>;

export type MaterialTab = "reviews" | "professors" | "faq" | "dorms";

// the study filters sheet's form: null means every university or faculty. Not undefined: React Hook
// Form shows a field's default in place of undefined, so "all" would show the previous pick
export type StudyFilterValues = {
  universityId: string | null;
  facultyId: string | null;
};
