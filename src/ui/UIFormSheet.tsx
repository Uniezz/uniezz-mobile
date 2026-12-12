import {
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetScrollView,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { UIBottomSheet } from "./UIBottomSheet";
import { UISheetActions, type UISheetActionsProps } from "./UISheetActions";
import { SHEET_FOOTER_FADE } from "@/utils";
import { UIAlert } from "./UIAlert";

// the device inset, not the screen's: inside a tab, useSafeAreaInsets() also counts the tab bar the sheet covers
const ThemedFooter = withUnistyles(BottomSheetFooter, (_theme, rt) => ({
  bottomInset: rt.insets.bottom,
}));

export type UIFormSheetProps = {
  ref: Ref<BottomSheetModal>;
  title: string;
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
  /** see UIBottomSheet */
  isDimmed?: boolean;
  children: ReactNode;
  /** the footer buttons; a sheet without them (a list of settings, switches that save at once) has no footer */
} & Partial<UISheetActionsProps>;

// a bottom sheet holding a form: the fields scroll, the action button is the sheet footer, so it stays above the keyboard
export const UIFormSheet = ({
  ref,
  title,
  actionLabel,
  onActionPress,
  onBackPress,
  backLabel,
  onDismiss,
  isDirty,
  hasOwnScroll,
  isDimmed,
  children,
  ...actions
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
  const renderFooter = (props: BottomSheetFooterProps) =>
    actionLabel && onActionPress ? (
      <ThemedFooter {...props}>
        <View style={styles.footer}>
          <UISheetActions
            actionLabel={actionLabel}
            onActionPress={onActionPress}
            {...actions}
          />
        </View>
      </ThemedFooter>
    ) : null;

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
      footerComponent={actionLabel ? renderFooter : undefined}
      onDismiss={onDismiss}
      onDismissAttempt={isDirty ? handleDismissAttempt : undefined}
      isDimmed={isDimmed}
    >
      {hasOwnScroll ? (
        children
      ) : (
        <BottomSheetScrollView
          // only under a footer: it replaces the content's bottom padding with the footer's height, 0 without one
          enableFooterMarginAdjustment={Boolean(actionLabel)}
          keyboardDismissMode="none"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content(Boolean(actionLabel))}
        >
          {children}
        </BottomSheetScrollView>
      )}
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  // under a footer the library adds the footer's height, which covers the home indicator; the rest lifts the
  // last field clear of the fade above the button
  content: (hasFooter: boolean) => ({
    gap: theme.vs(14),
    paddingHorizontal: theme.s(8),
    paddingTop: theme.vs(8),
    paddingBottom: hasFooter ? theme.vs(16) : rt.insets.bottom + theme.vs(16),
  }),
  // fades the scrolled form out behind the button
  footer: {
    paddingHorizontal: theme.s(8),
    paddingTop: theme.vs(SHEET_FOOTER_FADE),
    // the fill runs on under the home indicator inset, so fields scrolled below the button stay hidden
    paddingBottom: theme.vs(12) + rt.insets.bottom,
    marginBottom: -rt.insets.bottom,
    experimental_backgroundImage: `linear-gradient(to bottom, ${theme.colors.surface0}, ${theme.colors.surface} 40%)`,
  },
}));
