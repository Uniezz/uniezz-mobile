/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
// @ts-expect-error bun's own module; the project has no bun type declarations
import { mock } from "bun:test";

mock.module("expo-image-manipulator", () => ({
  ImageManipulator: {},
  SaveFormat: {},
}));
mock.module("expo-file-system", () => ({ File: class {}, Paths: {} }));
const { fileExtension, formatFileSize } = await import("../src/utils/media");

test("a file shows its extension, capped at four letters", () => {
  assert.equal(fileExtension("Lecture 3.pdf"), "PDF");
  assert.equal(fileExtension("notes.final.docx"), "DOCX");
  assert.equal(fileExtension("archive.markdown"), "MARK");
  assert.equal(fileExtension(".env"), "");
  assert.equal(fileExtension("README"), "");
  assert.equal(fileExtension(null), "");
});

test("a size reads in KB below a megabyte, MB with one decimal above", () => {
  assert.equal(formatFileSize(482113, "en"), "471 kB");
  assert.equal(formatFileSize(3.4 * 1024 * 1024, "en"), "3.4 MB");
  assert.equal(formatFileSize(10, "en"), "1 kB");
});
