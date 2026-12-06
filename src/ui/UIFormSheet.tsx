import {
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetScrollView,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { ComponentProps, ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { UIBottomSheet } from "./UIBottomSheet";
import { UIButton } from "./UIButton";
import { SHEET_FOOTER_FADE } from "@/utils";
import { UIText } from "./UIText";
import { Icon } from "./icons";
import { UIAlert } from "./UIAlert";

// the device inset, not the screen's: inside a tab, useSafeAreaInsets() also counts the tab bar the sheet covers
const ThemedFooter = withUnistyles(BottomSheetFooter, (_theme, rt) => ({
  bottomInset: rt.insets.bottom,
}));

type UIFormSheetProps = {
  ref: Ref<BottomSheetModal>;
  title: string;
  actionLabel: string;
  /** drawn left of the action's label, e.g. a paper plane on Send */
  actionIcon?: ComponentProps<typeof Icon>["name"];
  isActionDisabled: boolean;
  /** a spinner on the action while it saves */
  isActionLoading?: boolean;
  onActionPress: () => void;
  /** optional red button left of the action, e.g. delete */
  destructiveLabel?: string;
  onDestructivePress?: () => void;
  /** a spinner on the red button while it deletes; it then takes no taps */
  isDestructiveLoading?: boolean;
  /** back chevron left of the title, e.g. to leave a nested step */
  onBackPress?: () => void;
  backLabel?: string;
  /** e.g. reset the form, so a closed sheet drops unsaved edits */
  onDismiss?: () => void;
  /** unsaved edits: swiping is off, and a backdrop tap or the back chevron asks before discarding them */
  isDirty?: boolean;
  /** the children scroll themselves, e.g. a FlashList on the sheet's scrollable; a virtualized list needs
   * a bounded height, so the sheet then opens at its usual 80% cap instead of sizing to its content */
  hasOwnScroll?: boolean;
  children: ReactNode;
};

// a bottom sheet holding a form: the fields scroll, the action button is the sheet footer, so it stays above the keyboard
export const UIFormSheet = ({
  ref,
  title,
  actionLabel,
  actionIcon,
  isActionDisabled,
  isActionLoading,
  onActionPress,
  destructiveLabel,
  onDestructivePress,
  isDestructiveLoading,
  onBackPress,
  backLabel,
  onDismiss,
  isDirty,
  hasOwnScroll,
  children,
}: UIFormSheetProps) => {
  const { t } = useTranslation();
  const { dismiss } = useBottomSheetModal();
  // leaving with unsaved edits, by closing or going back, asks first
  const confirmDiscard = (onDiscard: () => void) =>
    UIAlert.show(
      t("app.unsavedChangesTitle"),
      t("app.discardChangesDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("app.discardChanges"),
          style: "destructive",
          onPress: onDiscard,
        },
      ],
    );
  const handleDismissAttempt = () => confirmDiscard(dismiss);
  const handleBackPress =
    onBackPress &&
    (() => (isDirty ? confirmDiscard(onBackPress) : onBackPress()));
  const renderFooter = (props: BottomSheetFooterProps) => (
    <ThemedFooter {...props}>
      <View style={styles.footer}>
        {destructiveLabel ? (
          <UIButton
            size="rg"
            type="danger"
            loading={isDestructiveLoading}
            onPress={onDestructivePress}
            style={styles.destructive}
          >
            <UIText size="md" weight="semibold">
              {destructiveLabel}
            </UIText>
          </UIButton>
        ) : null}
        <UIButton
          size="rg"
          disabled={isActionDisabled}
          loading={isActionLoading}
          onPress={onActionPress}
          style={styles.action}
        >
          {actionIcon ? (
            <Icon
              name={actionIcon}
              size={20}
              uniProps={(theme) => ({ color: theme.colors.ink })}
            />
          ) : null}
          <UIText size="md" color="black" weight="semibold">
            {actionLabel}
          </UIText>
        </UIButton>
      </View>
    </ThemedFooter>
  );

  return (
    <UIBottomSheet
      ref={ref}
      title={title}
      onBackPress={handleBackPress}
      backLabel={backLabel}
      snapPoints={hasOwnScroll ? ["80%"] : undefined}
      enableDynamicSizing={!hasOwnScroll}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      footerComponent={renderFooter}
      onDismiss={onDismiss}
      onDismissAttempt={isDirty ? handleDismissAttempt : undefined}
    >
      {hasOwnScroll ? (
        children
      ) : (
        <BottomSheetScrollView
          enableFooterMarginAdjustment
          keyboardDismissMode="none"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {children}
        </BottomSheetScrollView>
      )}
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: theme.vs(14),
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    paddingBottom: rt.insets.bottom,
  },
  // fades the scrolled form out behind the button
  footer: {
    flexDirection: "row",
    gap: theme.s(10),
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(SHEET_FOOTER_FADE),
    // the fill runs on under the home indicator inset, so fields scrolled below the button stay hidden
    paddingBottom: theme.vs(12) + rt.insets.bottom,
    marginBottom: -rt.insets.bottom,
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.surface0}, ${theme.colors.surface} 40%)`,
  },
  destructive: {
    width: "auto",
    paddingHorizontal: theme.s(24),
  },
  action: {
    flex: 1,
    width: "auto",
    flexDirection: "row",
    gap: theme.s(12),
  },
}));
