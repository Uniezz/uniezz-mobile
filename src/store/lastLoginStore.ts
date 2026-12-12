import { createMMKV } from "react-native-mmkv";
import type { LoginMethod } from "@/@types";

// how the student logged in last time, kept after logout, so the login screen can point them back to it
const storage = createMMKV({ id: "last-login" });
const KEY = "method";

export const getLastLoginMethod = () =>
  storage.getString(KEY) as LoginMethod | undefined;

export const setLastLoginMethod = (method: LoginMethod) =>
  storage.set(KEY, method);
