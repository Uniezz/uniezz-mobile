import type { HuePurchase, ShopItemKind, ShopItemPurchase } from "@/@types";
import { api } from "./client";

export async function getMyCoinGrants(cursor?: string) {
  const { data } = await api.GET("/rewards/me/grants", {
    params: { query: { cursor, limit: 20 } },
  });

  return data!;
}

export async function getMyDailyQuests() {
  const { data } = await api.GET("/rewards/me/quests");

  return data!;
}

export async function getMyChallenges() {
  const { data } = await api.GET("/rewards/me/challenges");

  return data!;
}

// what coins are paid for and what costs them, with the amounts set in the admin panel
export async function getCoinRates() {
  const { data } = await api.GET("/rewards/rates");

  return data!;
}

export async function getMyCoinSpends(cursor?: string) {
  const { data } = await api.GET("/rewards/me/spends", {
    params: { query: { cursor, limit: 20 } },
  });

  return data!;
}

// one shelf of the shop, a page at a time
export async function getMyShopItems(kind: ShopItemKind, cursor?: string) {
  const { data } = await api.GET("/rewards/me/items", {
    params: { query: { kind, cursor, limit: 20 } },
  });

  return data!;
}

// every purchase sends the price the student saw, so nobody pays one changed a moment ago
export async function buyShopItem({ id, price }: ShopItemPurchase) {
  const { data } = await api.PUT("/rewards/me/items/{id}", {
    params: { path: { id } },
    body: { price },
  });

  return data!;
}

export async function setShopItemWorn(id: string, worn: boolean) {
  const params = { path: { id } };
  if (worn) {
    await api.PUT("/rewards/me/items/{id}/worn", { params });
  } else {
    await api.DELETE("/rewards/me/items/{id}/worn", { params });
  }
}

export async function setMyNameColor(body: HuePurchase) {
  const { data } = await api.PUT("/rewards/me/name-color", { body });

  return data!;
}

export async function removeMyNameColor() {
  await api.DELETE("/rewards/me/name-color");
}

export async function setMyMessageColor(body: HuePurchase) {
  const { data } = await api.PUT("/rewards/me/message-color", { body });

  return data!;
}

export async function removeMyMessageColor() {
  await api.DELETE("/rewards/me/message-color");
}

export async function giftShopItem(
  studentId: string,
  { id, price }: ShopItemPurchase,
) {
  const { data } = await api.PUT("/profiles/{id}/gifts/{itemId}", {
    params: { path: { id: studentId, itemId: id } },
    body: { price },
  });

  return data!;
}
