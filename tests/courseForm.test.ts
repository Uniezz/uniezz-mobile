/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { canUploadCourseMaterial, toCourseValues } from "../src/utils/study";

const profile = {
  universityId: "umcs",
  programmes: [
    {
      id: "a",
      programme: "Informatyka",
      faculty: "Wydział Chemii",
      isPrimary: false,
    },
    {
      id: "b",
      programme: "Matematyka",
      faculty: "Wydział MFI",
      isPrimary: true,
    },
  ],
} as never;

const faculties = [
  { id: "chem", name: "Wydział Chemii" },
  { id: "mfi", name: " wydział mfi " },
] as never;

test("a new course starts in the primary programme's faculty with difficulty 3", () => {
  const values = toCourseValues(profile, undefined, faculties);
  assert.equal(values.facultyId, "mfi");
  assert.equal(values.difficulty, 3);
});

test("a new course has no faculty when the programme's is not listed", () => {
  assert.equal(toCourseValues(profile, undefined, []).facultyId, "");
});

test("materials need a course of the student's university", () => {
  assert.equal(canUploadCourseMaterial(profile, "umcs"), true);
  assert.equal(canUploadCourseMaterial(profile, "kul"), false);
  assert.equal(canUploadCourseMaterial(undefined, "umcs"), false);
});
