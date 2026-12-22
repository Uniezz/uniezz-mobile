import type { ImageSource } from "expo-image";
import type { MyShopItem } from "@/@types";
import { GIF_AVATAR_PERK } from "./shop";

// apart from ./style and ./shop, which bun tests load: bun cannot read a .webp
// the avatar frames students buy, by the key the API sends. The admin panel offers the same keys
// (uniezz-web src/schemas/shopItems.ts); one this build does not know shows no frame
export const AVATAR_FRAMES: Partial<Record<string, ImageSource>> = {
  cat: require("../../assets/frames/cat.webp"),
  neon: require("../../assets/frames/neon.webp"),
  fire: require("../../assets/frames/fire.webp"),
  flowers: require("../../assets/frames/flowers.webp"),
  exams: require("../../assets/frames/exams.webp"),
};

// items this build can draw: the admin panel may sell a frame or a kind added after it
export const isKnownItem = ({
  kind,
  value,
}: Pick<MyShopItem, "kind" | "value">) =>
  kind === "badge" ||
  (kind === "frame" && value in AVATAR_FRAMES) ||
  (kind === "perk" && value === GIF_AVATAR_PERK);
