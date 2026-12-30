import { createMMKV } from "react-native-mmkv";
import { GREET_PROMPT_INTERVAL } from "@/utils/chat";

const storage = createMMKV({ id: "greet-prompt" });

// the page with students to write to opens by itself on a launch, once in a few days; onboarding's step counts too
export const isGreetPromptDue = () =>
  Date.now() - (storage.getNumber("shownAt") ?? 0) > GREET_PROMPT_INTERVAL;
export const markGreetPromptShown = () => storage.set("shownAt", Date.now());
