import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { MyShopItem } from "@/@types";
import {
  useCoinRate,
  useMyProfile,
  useRemoveMyMessageColor,
  useRemoveMyNameColor,
  useSetMyMessageColor,
  useSetMyNameColor,
  useWearShopItem,
} from "@/hooks";
import { UIText } from "@/ui";
import { apiErrorKey, chatBubbleColor, nameColor } from "@/utils";
import { BuyItemSheet } from "./BuyItemSheet";
import { HueCard } from "./HueCard";
import { HueSheet } from "./HueSheet";
import { ShopGrid } from "./ShopGrid";
import { StylePreview } from "./StylePreview";

// the spend tab: how the student looks now, then shelves of items and of the colours. A tap on an owned item puts
// it on or takes it off, on any other it opens the item to buy
export const Shop = () => {
  const { t } = useTranslation();
  const hueRef = useRef<BottomSheetModal>(null);
  const messageHueRef = useRef<BottomSheetModal>(null);
  const itemRef = useRef<BottomSheetModal>(null);
  const [pickedItem, setPickedItem] = useState<MyShopItem>();
  const { data: profile } = useMyProfile();
  const { data: nameColorPrice } = useCoinRate("name_color");
  const { mutateAsync: setNameColor, isPending: isSaving } =
    useSetMyNameColor();
  const { mutateAsync: removeNameColor, isPending: isRemoving } =
    useRemoveMyNameColor();
  const { data: messageColorPrice } = useCoinRate("chat_color");
  const { mutateAsync: setMessageColor, isPending: isSavingMessage } =
    useSetMyMessageColor();
  const { mutateAsync: removeMessageColor, isPending: isRemovingMessage } =
    useRemoveMyMessageColor();
  const { mutate: wear } = useWearShopItem();

  const handleNameColorPress = () => hueRef.current?.present();
  const handleMessageColorPress = () => messageHueRef.current?.present();
  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));
  const handleItemPress = (item: MyShopItem) => {
    if (item.owned)
      return wear({ item, worn: !item.worn }, { onError: showError });
    setPickedItem(item);
    itemRef.current?.present();
  };
  const renderNamePreview = (nameHue: number) => (
    <StylePreview look={{ nameHue }} />
  );
  const renderMessagePreview = (messageHue: number) => (
    <View style={styles.bubble(messageHue)}>
      <UIText>{t("rewards.chatColorPreview")}</UIText>
    </View>
  );

  return (
    <View style={styles.shop}>
      <StylePreview />
      <ShopGrid onItemPress={handleItemPress} />
      <View style={styles.section}>
        <UIText weight="semibold" style={styles.title}>
          {t("rewards.colors")}
        </UIText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.shelf}
        >
          <HueCard
            title={t("rewards.nameColor")}
            price={nameColorPrice}
            onPress={handleNameColorPress}
          >
            <UIText size="xl" weight="bold" style={nameColor(profile?.style)}>
              Aa
            </UIText>
          </HueCard>
          <HueCard
            title={t("rewards.chatColor")}
            price={messageColorPrice}
            onPress={handleMessageColorPress}
          >
            <View style={styles.bubbleSample(profile?.style?.messageHue)}>
              <UIText size="sm">{t("rewards.colorSample")}</UIText>
            </View>
          </HueCard>
        </ScrollView>
      </View>
      <HueSheet
        ref={hueRef}
        title={t("rewards.nameColor")}
        description={t("rewards.nameColorHint")}
        hue={profile?.style?.nameHue}
        price={nameColorPrice}
        onSave={setNameColor}
        onRemove={removeNameColor}
        isSaving={isSaving}
        isRemoving={isRemoving}
        renderPreview={renderNamePreview}
      />
      <HueSheet
        ref={messageHueRef}
        title={t("rewards.chatColor")}
        description={t("rewards.chatColorHint")}
        hue={profile?.style?.messageHue}
        price={messageColorPrice}
        onSave={setMessageColor}
        onRemove={removeMessageColor}
        isSaving={isSavingMessage}
        isRemoving={isRemovingMessage}
        renderPreview={renderMessagePreview}
      />
      <BuyItemSheet ref={itemRef} item={pickedItem} />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  shop: { gap: theme.vs(16) },
  section: { gap: theme.vs(8) },
  title: { paddingHorizontal: theme.s(12) },
  // the first card lines up with the title; the rest scroll to the screen edge
  shelf: { gap: theme.s(8), paddingHorizontal: theme.s(12) },
  // the student's own colour, or the default one before they buy it
  bubbleSample: (hue: number | null | undefined) => ({
    paddingVertical: theme.vs(6),
    paddingHorizontal: theme.s(12),
    borderRadius: theme.vs(14),
    backgroundColor:
      typeof hue === "number" ? chatBubbleColor(hue) : theme.colors.purpleDeep,
  }),
  bubble: (hue: number) => ({
    alignSelf: "flex-end",
    paddingVertical: theme.vs(10),
    paddingHorizontal: theme.s(14),
    borderRadius: theme.vs(16),
    backgroundColor: chatBubbleColor(hue),
  }),
}));
