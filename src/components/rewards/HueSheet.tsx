import {
  type BottomSheetModal,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import { type ReactNode, type Ref, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import type { HuePurchase } from "@/@types";
import { UIAlert, UIFormSheet, UIText } from "@/ui";
import { apiErrorKey, DEFAULT_HUE } from "@/utils";
import { HuePicker } from "./HuePicker";

type HueSheetProps = {
  ref: Ref<BottomSheetModal>;
  title: string;
  description: string;
  /** the colour set now, if any */
  hue: number | null | undefined;
  /** what a change costs; the button waits for it */
  price: number | undefined;
  onSave: (purchase: HuePurchase) => Promise<unknown>;
  onRemove: () => Promise<unknown>;
  isSaving: boolean;
  isRemoving: boolean;
  renderPreview: (hue: number) => ReactNode;
  onDismiss?: () => void;
};

// picks and buys a colour, with a live preview: the student's name or a chat's messages. Taking it off is free
export const HueSheet = ({
  ref,
  title,
  description,
  hue,
  price,
  onSave,
  onRemove,
  isSaving,
  isRemoving,
  renderPreview,
  onDismiss,
}: HueSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  const [draft, setDraft] = useState<number>();
  const shown = draft ?? hue ?? DEFAULT_HUE;

  const handleSavePress = async () => {
    if (price === undefined) return;
    try {
      await onSave({ hue: shown, price });
      dismiss();
      toast.success(t("rewards.bought"));
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  const handleRemoveConfirm = async () => {
    try {
      await onRemove();
      dismiss();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  // the same colour costs coins again, so it asks first
  const handleRemovePress = () =>
    UIAlert.show(
      t("rewards.removeColorTitle"),
      t("rewards.removeColorMessage"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("rewards.removeColor"),
          style: "destructive",
          onPress: handleRemoveConfirm,
        },
      ],
    );
  const handleDismiss = () => {
    setDraft(undefined);
    onDismiss?.();
  };

  return (
    <UIFormSheet
      ref={ref}
      title={title}
      actionLabel={t("rewards.buy")}
      actionPrice={price}
      isActionDisabled={price === undefined || shown === hue || isSaving}
      isActionLoading={isSaving}
      onActionPress={handleSavePress}
      destructiveLabel={
        typeof hue === "number" ? t("rewards.removeColor") : undefined
      }
      onDestructivePress={handleRemovePress}
      isDestructiveLoading={isRemoving}
      onDismiss={handleDismiss}
    >
      <HuePicker
        hue={shown}
        onChange={setDraft}
        accessibilityLabel={title}
        renderPreview={renderPreview}
      />
      <UIText size="sm" color="secondary">
        {description}
      </UIText>
    </UIFormSheet>
  );
};
