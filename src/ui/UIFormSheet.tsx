import { PortalHost } from "@gorhom/portal";
import {
  BottomSheetFooter,
  BottomSheetFooterProps,
  BottomSheetModal,
  type BottomSheetModalProps,
  BottomSheetScrollView,
  useBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { UIBottomSheet } from "./UIBottomSheet";
import { type UISheetActionsProps } from "./UISheetActions";
import { UISheetFooter } from "./UISheetFooter";
import { SHEET_FOOTER_HOST } from "@/utils";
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
  /** "push" keeps a sheet already open under this one; by default it closes */
  stackBehavior?: BottomSheetModalProps["stackBehavior"];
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
  stackBehavior,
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
  // the sheet's own buttons and a page's UISheetFooter both show here
  const renderFooter = (props: BottomSheetFooterProps) => (
    <ThemedFooter {...props}>
      <PortalHost name={SHEET_FOOTER_HOST} />
    </ThemedFooter>
  );
  const footer =
    actionLabel && onActionPress ? (
      <UISheetFooter
        actionLabel={actionLabel}
        onActionPress={onActionPress}
        {...actions}
      />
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
      footerComponent={renderFooter}
      onDismiss={onDismiss}
      onDismissAttempt={isDirty ? handleDismissAttempt : undefined}
      isDimmed={isDimmed}
      stackBehavior={stackBehavior}
    >
      {footer}
      {hasOwnScroll ? (
        children
      ) : (
        <BottomSheetScrollView
          // adds the footer's height under the content, 0 while the footer is empty
          enableFooterMarginAdjustment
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
}));
