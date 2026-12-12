// uniezz.pl pages the app opens itself (universal / app links), by their web path prefix; the id after
// the prefix becomes the app route's [id]. Keep in step with the web AASA file and app.json intentFilters,
// whose Android pathAdvancedPattern takes only a uuid after the prefix, so edit and new forms stay on the
// web. shortcut: Android 11 and older ignore pathAdvancedPattern and open these links on the web
export const WEB_LINK_ROUTES = [
  ["/feed/post/", "/post"],
  ["/connections/students/", "/student"],
  ["/exams/courses/", "/course"],
] as const;

// the site a link leads to, from the parsed URL (never its text), for the leaving-uniezz warning; undefined for
// uniezz.pl and its subdomains, which open without it. The whole host is shown, so uniezz.pl.evil.com reads as such
export const externalLinkHost = (link: string) => {
  const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "");
  return host === "uniezz.pl" || host.endsWith(".uniezz.pl") ? undefined : host;
};
