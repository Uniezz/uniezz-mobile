import { FlashList } from "@shopify/flash-list";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MyShopItem, ShopItemKind } from "@/@types";
import { useMyShopItems } from "@/hooks";
import { UIQueryError, UISkeleton, UIText } from "@/ui";
import { isKnownItem, SHOP_CARD_HEIGHT } from "@/utils";
import { ShopItemCard } from "./ShopItemCard";

type ShopShelfProps = {
  kind: ShopItemKind;
  title: string;
  onItemPress: (item: MyShopItem) => void;
  /** for another student: only what can be given, each with its price, whether or not the giver owns it */
  isGift: boolean;
};

// one kind of item in a row that scrolls sideways and loads its next page near the end; hidden while empty
export const ShopShelf = ({
  kind,
  title,
  onItemPress,
  isGift,
}: ShopShelfProps) => {
  const { t } = useTranslation();
  const {
    data,
    isPending,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useMyShopItems(kind);
  // an item this build cannot draw stays off the shelf
  const items = (data?.pages.flatMap((page) => page.items ?? []) ?? []).filter(
    isKnownItem,
  );
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };

  if (isPending) return <UISkeleton height={SHOP_CARD_HEIGHT} />;
  if (isError)
    return <UIQueryError message={t("apiState.error")} onRetry={refetch} />;
  if (!items.length) return null;
  return (
    <View style={styles.section}>
      <UIText weight="semibold" style={styles.title}>
        {title}
      </UIText>
      <FlashList
        horizontal
        data={items}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        onEndReached={handleEndReached}
        style={styles.list}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          // FlashList ignores gap: each card keeps its own spacing
          <View style={styles.item}>
            <ShopItemCard item={item} isGift={isGift} onPress={onItemPress} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  section: { gap: theme.vs(8) },
  title: { paddingHorizontal: theme.s(12) },
  list: { height: theme.vs(SHOP_CARD_HEIGHT) },
  // the first card lines up with the title; the rest scroll to the screen edge
  content: { paddingHorizontal: theme.s(12) },
  item: { marginRight: theme.s(8) },
}));
