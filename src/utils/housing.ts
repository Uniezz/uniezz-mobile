import type { TFunction } from "i18next";
import type { Dorm } from "@/@types";

// a bed's monthly price as "650–900 zł / mies.", one price when both ends match, "" without prices
export const dormPriceRange = (
  { priceMin, priceMax }: Pick<Dorm, "priceMin" | "priceMax">,
  t: TFunction,
) => {
  if (priceMin === null) return "";
  return priceMax === null || priceMax === priceMin
    ? t("housing.price", { price: priceMin })
    : t("housing.priceRange", { min: priceMin, max: priceMax });
};

// universities shown on a dorm row; the rest are counted as +N so the row never cuts a name off
export const DORM_ROW_UNIVERSITIES = 2;
