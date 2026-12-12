import assert from "node:assert/strict";
import { test } from "node:test";
import { externalLinkHost } from "../src/utils/links";

test("our own domain and its subdomains open without the warning", () => {
  assert.equal(externalLinkHost("https://uniezz.pl/feed"), undefined);
  assert.equal(externalLinkHost("https://app.uniezz.pl"), undefined);
  assert.equal(externalLinkHost("https://WWW.Uniezz.pl/"), undefined);
});

test("another site shows its real host, never one that only starts like ours", () => {
  assert.equal(
    externalLinkHost("https://uniezz.pl.evil.com/pay"),
    "uniezz.pl.evil.com",
  );
  assert.equal(externalLinkHost("https://notuniezz.pl"), "notuniezz.pl");
  assert.equal(externalLinkHost("https://www.google.com/maps"), "google.com");
});
