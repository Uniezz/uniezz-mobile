import type { CoinRate, CoinSpend, MyShopItem } from "@/@types";

// the shop's shelves, in order: the item kind and its title
export const SHOP_SECTIONS = [
  ["frame", "rewards.frames"],
  ["badge", "rewards.badges"],
  ["perk", "rewards.perks"],
] as const;

// a shop card's height, in vs: the picture, the price and a sale's end date; a sideways FlashList takes its
// height from its box, so the shelf is this tall
export const SHOP_CARD_HEIGHT = 150;

// the perk that lets a student set a GIF as the avatar
export const GIF_AVATAR_PERK = "gif_avatar";

// the kinds a student wears; a perk is a right, and cannot be given either
export const isWearable = ({ kind }: Pick<MyShopItem, "kind">) =>
  kind === "badge" || kind === "frame";

// an item's name, a key filled with its badge
export const shopItemLabel = ({
  kind,
  value,
}: Pick<MyShopItem, "kind" | "value">) =>
  kind === "badge"
    ? "rewards.badgeName"
    : kind === "frame"
      ? `rewards.frame.${value}`
      : "rewards.gifAvatar";

export const coinRate = (
  rates: CoinRate[] | null | undefined,
  key: CoinRate["key"],
) => rates?.find((rate) => rate.key === key)?.amount;

// every reason the API sends; it may add more, so lookups fall back to rewards.reasonOther
export const COIN_SPEND_REASON_LABELS: Record<CoinSpend["reason"], string> = {
  name_color: "rewards.nameColor",
  post_frame: "rewards.postFrame",
  chat_color: "rewards.chatColor",
  super_like: "connections.superLike",
  item: "rewards.spendItem",
  gift: "rewards.spendGift",
};

export const GIFT_CODES: Record<string, string> = {
  account_too_new: "rewards.giftAccountTooNew",
  already_owned: "rewards.giftAlreadyOwned",
};

// where the colour slider starts before a colour was ever picked: the app's purple
export const DEFAULT_HUE = 271;
