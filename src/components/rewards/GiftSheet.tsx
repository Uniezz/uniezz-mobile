import {
  type BottomSheetModal,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { MyShopItem } from "@/@types";
import { useGiftShopItem } from "@/hooks";
import { UIAlert, UIFormSheet } from "@/ui";
import { apiErrorKey, shopItemLabel } from "@/utils";
import { ShopGrid } from "./ShopGrid";

type GiftSheetProps = {
  ref: Ref<BottomSheetModal>;
  studentId: string;
  name: string;
};

// a badge or a frame for another student, from their profile
export const GiftSheet = ({ ref, studentId, name }: GiftSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { mutateAsync: gift, isPending } = useGiftShopItem(studentId);

  const handleItemPress = (item: MyShopItem) => {
    if (isPending) return;
    const handleConfirm = async () => {
      try {
        await gift(item);
        dismiss();
        toast.success(t("rewards.giftSent"));
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    };
    UIAlert.show(
      t(shopItemLabel(item), { badge: item.value }),
      t("rewards.giftMessage", { name, price: item.price }),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        { text: t("rewards.giftSend"), onPress: handleConfirm },
      ],
    );
  };

  return (
    <UIFormSheet ref={ref} title={t("rewards.giftTitle")}>
      <ShopGrid isGift onItemPress={handleItemPress} />
    </UIFormSheet>
  );
};
