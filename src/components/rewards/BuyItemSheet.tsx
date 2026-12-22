import {
  type BottomSheetModal,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { MyShopItem } from "@/@types";
import { useBuyShopItem, useWearShopItem } from "@/hooks";
import { UIFormSheet, UIText } from "@/ui";
import { apiErrorKey, isWearable, shopItemLabel } from "@/utils";
import { StylePreview } from "./StylePreview";

type BuyItemSheetProps = {
  ref: Ref<BottomSheetModal>;
  item: MyShopItem | undefined;
};

// an item tried on before it is bought; once bought it is put on at once
export const BuyItemSheet = ({ ref, item }: BuyItemSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const { mutateAsync: buy, isPending } = useBuyShopItem();
  const { mutate: wear } = useWearShopItem();
  const showError = (error: unknown) => toast.error(t(apiErrorKey(error)));

  const handleBuyPress = async () => {
    if (!item) return;
    try {
      await buy(item);
      dismiss();
      toast.success(t("rewards.bought"));
      if (isWearable(item)) wear({ item, worn: true }, { onError: showError });
    } catch (error) {
      showError(error);
    }
  };

  return (
    <UIFormSheet
      ref={ref}
      title={item ? t(shopItemLabel(item), { badge: item.value }) : ""}
      actionLabel={t("rewards.buy")}
      actionPrice={item?.price}
      isActionDisabled={!item || isPending}
      isActionLoading={isPending}
      onActionPress={handleBuyPress}
    >
      {item && isWearable(item) ? (
        <StylePreview look={{ [item.kind]: item.value }} />
      ) : null}
      <UIText size="sm" color="secondary">
        {t(
          item && !isWearable(item)
            ? "rewards.gifAvatarHint"
            : "rewards.itemForever",
        )}
      </UIText>
    </UIFormSheet>
  );
};
