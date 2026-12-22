import type { components } from "./schema";

// the account's push switches: every push, then one per category
export type PushSettings = components["schemas"]["NotificationSettings"];
export type PushCategory = Exclude<keyof PushSettings, "enabled" | "emailNews">;
// one entry of the in-app notification list, and who did it
export type ApiNotification = components["schemas"]["Notification"];
export type ApiNotificationActor = components["schemas"]["Actor"];
