import { useTranslation } from "react-i18next";
import type { MyShopItem } from "@/@types";
import { SHOP_SECTIONS } from "@/utils";
import { ShopShelf } from "./ShopShelf";

type ShopGridProps = {
  onItemPress: (item: MyShopItem) => void;
  /** for another student: only what can be given, each with its price, whether or not the giver owns it */
  isGift?: boolean;
};

// everything on sale: a shelf per kind, each loading on its own; a gift skips the perks, which cannot be given
export const ShopGrid = ({ onItemPress, isGift = false }: ShopGridProps) => {
  const { t } = useTranslation();
  return SHOP_SECTIONS.filter(([kind]) => !isGift || kind !== "perk").map(
    ([kind, title]) => (
      <ShopShelf
        key={kind}
        kind={kind}
        title={t(title)}
        isGift={isGift}
        onItemPress={onItemPress}
      />
    ),
  );
};
