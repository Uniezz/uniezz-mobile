import { atUsername } from "./feed";

export const UNIVERSITY_SHORT_NAMES: Record<string, string> = {
  umcs: "UMCS",
  umlub: "UM",
  kul: "KUL",
  up: "UP",
  pollub: "POLLUB",
  wspa: "WSPA",
  wsei: "WSEI",
  answp: "ANS WP",
};

// Bundled logos by university id; ids without one fall back to letters.
// a bundled image's asset id, as require() gives it
export const UNIVERSITY_LOGOS: Record<string, number> = {
  umcs: require("../../assets/images/universities/umcs.png"),
  umlub: require("../../assets/images/universities/umlub.png"),
  kul: require("../../assets/images/universities/kul.png"),
  up: require("../../assets/images/universities/up.png"),
  pollub: require("../../assets/images/universities/pollub.png"),
  wspa: require("../../assets/images/universities/wspa.png"),
  wsei: require("../../assets/images/universities/wsei.png"),
  answp: require("../../assets/images/universities/answp.png"),
};

// a student row's second line: the university code, then the @username unless the name above is already it
export const studentSubtitle = (student: {
  firstName: string | null;
  lastName: string | null;
  username?: string | null;
  universityId: string;
}) =>
  [
    UNIVERSITY_SHORT_NAMES[student.universityId] ??
      student.universityId.toUpperCase(),
    (student.firstName || student.lastName) && atUsername(student),
  ]
    .filter(Boolean)
    .join(" · ");
