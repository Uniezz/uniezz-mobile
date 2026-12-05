import type {
  AddCourseFileInput,
  CatalogueProgramme,
  CourseFilters,
  CreateCourseInput,
  StudyFileFilters,
  UpdateCourseInput,
} from "@/@types";
import { api } from "./client";

export async function getCourses(filters: CourseFilters, cursor?: string) {
  const { data } = await api.GET("/study/courses", {
    params: { query: { ...filters, cursor, limit: 20 } },
  });

  return data!;
}

// the programmes of a university's catalogue, by name when q is given
export async function getCatalogueProgrammes(
  universityId: string,
  q: string | undefined,
  level: CatalogueProgramme["level"] | undefined,
  cursor?: string,
) {
  const { data } = await api.GET("/study/programmes", {
    // the first 10 matches by name: one name runs at several levels and faculties, so 3 hid some
    params: { query: { universityId, q, level, cursor, limit: 10 } },
  });

  return data!;
}

// up to 5 courses of a faculty with names like the given one, most similar first
export async function getSimilarCourses(facultyId: string, name: string) {
  const { data } = await api.GET("/study/courses/similar", {
    params: { query: { facultyId, name } },
  });

  return data!;
}

export async function getCourse(id: string) {
  const { data } = await api.GET("/study/courses/{id}", {
    params: { path: { id } },
  });

  return data!;
}

export async function createCourse(body: CreateCourseInput) {
  const { data } = await api.POST("/study/courses", { body });

  return data!;
}

export async function updateCourse({
  id,
  body,
}: {
  id: string;
  body: UpdateCourseInput;
}) {
  const { data } = await api.PATCH("/study/courses/{id}", {
    params: { path: { id } },
    body,
  });

  return data!;
}

// the API also deletes the course's files and comments; another student's course is left as it is
export async function deleteCourse(id: string) {
  await api.DELETE("/study/courses/{id}", { params: { path: { id } } });
}

export async function addCourseFile({
  id,
  body,
}: {
  id: string;
  body: AddCourseFileInput;
}) {
  const { data } = await api.POST("/study/courses/{id}/files", {
    params: { path: { id } },
    body,
  });

  return data!;
}

export async function rateCourse({
  id,
  rating,
}: {
  id: string;
  rating: number;
}) {
  const { data } = await api.PUT("/study/courses/{id}/rating", {
    params: { path: { id } },
    body: { rating },
  });

  return data!;
}

// takes back the student's own rating; the course comes back fresh with its new average
export async function deleteMyCourseRating(id: string) {
  await api.DELETE("/study/courses/{id}/rating", { params: { path: { id } } });
  return getCourse(id);
}

export async function getCourseComments(id: string, cursor?: string) {
  const { data } = await api.GET("/study/courses/{id}/comments", {
    params: { path: { id }, query: { cursor, limit: 20 } },
  });

  return data!;
}

export async function addCourseComment({
  id,
  content,
}: {
  id: string;
  content: string;
}) {
  const { data } = await api.POST("/study/courses/{id}/comments", {
    params: { path: { id } },
    body: { content },
  });

  return data!;
}

export async function deleteCourseComment(id: string) {
  await api.DELETE("/study/comments/{id}", { params: { path: { id } } });
}

export async function getCourseFiles(id: string, cursor?: string) {
  const { data } = await api.GET("/study/courses/{id}/files", {
    params: { path: { id }, query: { cursor, limit: 20 } },
  });

  return data!;
}

export async function searchStudyFiles(
  filters: StudyFileFilters,
  cursor?: string,
) {
  const { data } = await api.GET("/study/files", {
    params: { query: { ...filters, cursor, limit: 20 } },
  });

  return data!;
}

export async function getStudyFile(id: string) {
  const { data } = await api.GET("/study/files/{id}", {
    params: { path: { id } },
  });
  return data!;
}

export async function deleteStudyFile(id: string) {
  await api.DELETE("/study/files/{id}", { params: { path: { id } } });
}

export async function getProfessors(
  universityId?: string,
  cursor?: string,
  query?: string,
) {
  const { data } = await api.GET("/study/professors", {
    params: {
      query: { universityId, cursor, limit: 20, q: query || undefined },
    },
  });

  return data!;
}

export async function rateProfessor({
  id,
  rating,
}: {
  id: string;
  rating: number;
}) {
  const { data } = await api.PUT("/study/professors/{id}/rating", {
    params: { path: { id } },
    body: { rating },
  });

  return data!;
}

// takes back the student's own rating; the professor comes back fresh with the new average
export async function deleteMyProfessorRating(id: string) {
  await api.DELETE("/study/professors/{id}/rating", {
    params: { path: { id } },
  });
  return getProfessor(id);
}

export async function getProfessor(id: string) {
  const { data } = await api.GET("/study/professors/{id}", {
    params: { path: { id } },
  });

  return data!;
}

// newest first, anonymous; isMine marks the student's own
export async function getProfessorReviews(id: string, cursor?: string) {
  const { data } = await api.GET("/study/professors/{id}/reviews", {
    params: { path: { id }, query: { cursor, limit: 20 } },
  });

  return data!;
}

// one review per student: writing again replaces it
export async function reviewProfessor({
  id,
  content,
}: {
  id: string;
  content: string;
}) {
  const { data } = await api.PUT("/study/professors/{id}/review", {
    params: { path: { id } },
    body: { content },
  });

  return data!;
}

export async function deleteMyProfessorReview(id: string) {
  await api.DELETE("/study/professors/{id}/review", {
    params: { path: { id } },
  });
}
