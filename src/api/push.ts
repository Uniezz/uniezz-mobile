import { api } from "./client";

// one token per session: a new one replaces the old, and one another session held moves here
export async function registerMyPushToken(token: string) {
  await api.PUT("/push/tokens/me", { body: { token } });
}

// a tap on a campaign's push or its entry in the list, for its statistics; repeating it changes nothing
export async function markCampaignOpened(id: string) {
  await api.PUT("/campaigns/{id}/opened", { params: { path: { id } } });
}
