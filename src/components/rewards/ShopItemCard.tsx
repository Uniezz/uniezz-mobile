import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MyShopItem } from "@/@types";
import { useMyProfile } from "@/hooks";
import { UIAvatar, UICoin, UIPressable, UIText } from "@/ui";
import {
  formatCompactCount,
  isWearable,
  SHOP_CARD_HEIGHT,
  shopItemLabel,
} from "@/utils";

type ShopItemCardProps = {
  item: MyShopItem;
  /** shows the price even on an item the giver owns */
  isGift: boolean;
  onPress: (item: MyShopItem) => void;
};

// one item: its picture, then its price, or once owned whether it is worn
export const ShopItemCard = ({ item, isGift, onPress }: ShopItemCardProps) => {
  const { t, i18n } = useTranslation();
  const { data: profile } = useMyProfile();
  const isOwned = item.owned && !isGift;
  const label = t(shopItemLabel(item), { badge: item.value });
  const state = item.worn
    ? t("rewards.takeOff")
    : isWearable(item)
      ? t("rewards.wear")
      : t("rewards.owned");
  const handlePress = () => onPress(item);

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${isOwned ? state : item.price}`}
      accessibilityState={{ selected: isOwned && item.worn }}
      // a perk once bought is only kept
      disabled={isOwned && !isWearable(item)}
      onPress={handlePress}
      style={styles.card(isOwned && item.worn)}
    >
      <View style={styles.picture}>
        {item.kind === "frame" ? (
          <UIAvatar
            size="lg"
            imageSrc={isGift ? null : profile?.avatarUrl}
            frame={item.value}
          />
        ) : (
          <UIText size="xl" weight="bold" emoji={item.kind === "badge"}>
            {item.kind === "badge" ? item.value : "GIF"}
          </UIText>
        )}
      </View>
      {isOwned ? (
        <UIText size="sm" color="secondary" numberOfLines={1}>
          {state}
        </UIText>
      ) : (
        <View style={styles.price}>
          <UICoin size="xs" />
          <UIText size="sm" weight="semibold">
            {formatCompactCount(item.price)}
          </UIText>
        </View>
      )}
      {item.endsAt && !isOwned ? (
        <UIText size="xs" color="secondary" numberOfLines={1}>
          {t("rewards.until", {
            date: new Intl.DateTimeFormat(i18n.resolvedLanguage, {
              day: "numeric",
              month: "short",
            }).format(new Date(item.endsAt)),
          })}
        </UIText>
      ) : null}
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // one size on every shelf; the border is always there, so wearing an item moves nothing
  card: (isWorn: boolean) => ({
    width: theme.s(108),
    height: theme.vs(SHOP_CARD_HEIGHT),
    // room is kept for a sale's end date; without one the picture and price sit in the middle
    justifyContent: "center",
    alignItems: "center",
    gap: theme.vs(6),
    padding: theme.s(12),
    borderRadius: theme.vs(16),
    borderWidth: 1,
    borderColor: isWorn ? theme.colors.lavender : theme.colors.white10,
    backgroundColor: theme.colors.surface,
  }),
  picture: {
    height: theme.vs(72),
    justifyContent: "center",
    alignItems: "center",
  },
  price: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
  },
}));
