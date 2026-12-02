import type { Transition } from "react-native-ease";
import type {
  Profile,
  Programme,
  Course,
  CourseFileType,
  CourseFormValues,
  Faculty,
  MaterialTab,
} from "@/@types";

// RatingInput: the values a tap can pick, as the API takes them
export const RATING_SLOTS = [1, 2, 3, 4, 5] as const;
// RatingInput icon sizes in design points
export const RATING_ICON_SIZE = { default: 28, compact: 20 } as const;
// RatingInput: a tap just above or below the row still rates
export const RATING_HIT_SLOP = { top: 8, bottom: 8 };
// RatingInput: a filled icon springs in from a smaller one
export const RATING_FILLED = { opacity: 1, scale: 1 };
export const RATING_EMPTY = { opacity: 0, scale: 0.4 };
export const RATING_FILL_TRANSITION: Transition = {
  type: "spring",
  damping: 12,
  stiffness: 260,
};

export const MATERIAL_TABS: readonly (readonly [MaterialTab, string])[] = [
  ["reviews", "app.courseReviews"],
  ["professors", "app.professorRatings"],
  ["mine", "app.myUploads"],
];

export const FILE_TYPES = {
  exam: "study.typeExam",
  colloquium: "study.typeColloquium",
  lab: "study.typeLab",
  notes: "study.typeNotes",
} as const satisfies Record<CourseFileType, string>;

// shared by courses, files and comments: 30 creates per hour
export const STUDY_CREATE_ERRORS: Record<number, string> = {
  429: "study.rateLimit",
};

// a course name the faculty already has; a similar one only when another student created it after
// the form's check
export const COURSE_CREATE_CODES: Record<string, string> = {
  course_exists: "study.courseExists",
  similar_courses: "study.similarCourses",
};

export const primaryProgramme = (profile?: Profile): Programme | undefined =>
  profile?.programmes?.find(({ isPrimary }) => isPrimary) ??
  profile?.programmes?.[0];

const sameText = (a: string, b: string) =>
  a.trim().toLocaleLowerCase("pl") === b.trim().toLocaleLowerCase("pl");

// a new course starts in the faculty of the student's primary programme, matched by name among the
// university's faculties; an edited one keeps its own
export const toCourseValues = (
  profile?: Profile,
  course?: Course,
  faculties: Faculty[] = [],
): CourseFormValues => {
  const programmeFaculty = primaryProgramme(profile)?.faculty;
  return {
    name: course?.name ?? "",
    description: course?.description ?? "",
    difficulty: course?.difficulty ?? 3,
    facultyId:
      course?.facultyId ??
      (programmeFaculty
        ? faculties.find(({ name }) => sameText(name, programmeFaculty))?.id
        : undefined) ??
      "",
    materials: [],
    materialType: "exam",
  };
};

// materials can be added only to courses of the student's own university
export const canUploadCourseMaterial = (
  profile: Profile | undefined,
  universityId: string,
) => !!profile && profile.universityId === universityId;
