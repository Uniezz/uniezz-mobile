import { createMMKV } from "react-native-mmkv";
import type { MeetPage } from "@/@types";

const storage = createMMKV({ id: "meet-page" });

// the Meet tab opens on the page the student was on last; the map at first
export const getMeetPage = (): MeetPage =>
  storage.getString("page") === "people" ? "people" : "map";
export const saveMeetPage = (page: MeetPage) => storage.set("page", page);
