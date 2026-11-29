// The API matches up to 5 words of at least 3 characters; shorter words are dropped.
export function toSearchQuery(text: string): string | undefined {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length >= 3)
    .slice(0, 5);
  return words.length ? words.join(" ") : undefined;
}

// the API's rule for a search in one chat: 1 to 5 words, each at least 3 characters
export function isThreadSearchValid(text: string) {
  const words = text.trim().split(/\s+/);
  return words.length <= 5 && words.every((word) => [...word].length >= 3);
}
