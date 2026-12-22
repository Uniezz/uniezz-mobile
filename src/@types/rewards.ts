import type { components, operations } from "./schema";

export type CoinGrant = components["schemas"]["CoinGrant"];
export type CoinGrantsPage =
  components["schemas"]["ListMyCoinGrantsOutputBody"];
export type DailyQuests = components["schemas"]["DailyQuests"];
export type QuestProgress = components["schemas"]["QuestProgress"];
export type RedeemInviteInput = components["schemas"]["RedeemInviteInputBody"];
export type RedeemInviteResult =
  components["schemas"]["RedeemInviteOutputBody"];
export type RedeemInviteFormValues = { code: string };
export type MyChallenge = components["schemas"]["MyChallenge"];
export type MyChallengesPage =
  components["schemas"]["ListMyChallengesOutputBody"];
export type CoinRate = components["schemas"]["CoinRate"];
export type CoinSpend = components["schemas"]["CoinSpend"];
export type MyShopItem = components["schemas"]["MyShopItem"];
// the kinds the shop lists one shelf at a time
export type ShopItemKind = NonNullable<
  NonNullable<operations["listMyShopItems"]["parameters"]["query"]>["kind"]
>;
export type MyShopItemsPage =
  components["schemas"]["ListMyShopItemsOutputBody"];
// an item and the price the student saw on it
export type ShopItemPurchase = Pick<MyShopItem, "id" | "price">;
// a colour (its hue, 0-359) and the price the student saw: a name's or a chat's
export type HuePurchase = components["schemas"]["SetMyNameColorInputBody"];
/** one line of the coin history: a payout above zero, a purchase below */
export type CoinHistoryEntry = {
  label: string;
  createdAt: string;
  amount: number;
};
