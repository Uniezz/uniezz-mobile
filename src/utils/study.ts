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
// StudyRow: a course's difficulty from 1 to 5, one bar segment each
export const DIFFICULTY_LEVELS = [1, 2, 3, 4, 5] as const;
// star sizes in design points: RatingInput's two sizes, and the star beside an average in StudyRating
export const RATING_ICON_SIZE = {
  default: 30,
  compact: 22,
  average: 16,
} as const;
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
  ["dorms", "housing.tab"],
  ["faq", "tabs.faq"],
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
// the faculty of the student's main programme, matched by name in the university's list
export const ownFacultyId = (profile?: Profile, faculties: Faculty[] = []) => {
  const programmeFaculty = primaryProgramme(profile)?.faculty;
  return programmeFaculty
    ? faculties.find(({ name }) => sameText(name, programmeFaculty))?.id
    : undefined;
};

// the student's own faculty first, the rest in the university's order
export const ownFacultyFirst = (faculties: Faculty[], ownId?: string) => [
  ...faculties.filter(({ id }) => id === ownId),
  ...faculties.filter(({ id }) => id !== ownId),
];

export const toCourseValues = (
  profile?: Profile,
  course?: Course,
  faculties: Faculty[] = [],
): CourseFormValues => {
  return {
    name: course?.name ?? "",
    description: course?.description ?? "",
    difficulty: course?.difficulty ?? 3,
    facultyId: course?.facultyId ?? ownFacultyId(profile, faculties) ?? "",
    materials: [],
    materialType: "exam",
  };
};

// materials can be added only to courses of the student's own university
export const canUploadCourseMaterial = (
  profile: Profile | undefined,
  universityId: string,
) => !!profile && profile.universityId === universityId;

// a course's or professor's average and count with the student's rating swapped for nextRating (0 takes
// it back), shown the moment they tap while the API saves it
export function projectRating(
  item: {
    ratingAverage: number;
    ratingCount: number;
    myRating?: number | null;
  },
  nextRating: number,
) {
  const previous = item.myRating ?? 0;
  const ratingCount =
    item.ratingCount - (previous > 0 ? 1 : 0) + (nextRating > 0 ? 1 : 0);
  const total = item.ratingAverage * item.ratingCount - previous + nextRating;
  return { ratingCount, ratingAverage: ratingCount ? total / ratingCount : 0 };
}

// a study file's URL that is a photo, told by its extension: the file has no content type of its own
// what a course file may be: any photo format (the upload converts it to JPEG) or a PDF
export const COURSE_MATERIAL_TYPES = ["image/*", "application/pdf"];
// files picked for a course at once, as the API's per-request limit
export const MAX_COURSE_MATERIALS = 10;

export const STUDY_IMAGE_URL = /\.(jpe?g|png|webp)(\?|#|$)/i;

// a picked file's name as its course file title: the API wants 3 to 150 characters
export const materialTitle = (name: string) =>
  name.length < 3 ? `${name} file` : name.slice(0, 150);

// the course's photos, in the grid's order, for the viewer to swipe through
export const studyImageUrls = (files: { url: string | null }[]) =>
  files.flatMap(({ url }) => (url && STUDY_IMAGE_URL.test(url) ? [url] : []));
