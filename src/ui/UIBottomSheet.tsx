import {
  BottomSheetBackdrop,
  BottomSheetHandle,
  BottomSheetModal,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
  type BottomSheetHandleProps,
  type BottomSheetModalProps,
} from "@gorhom/bottom-sheet";
import type { ReactNode, Ref } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { UIBlur } from "./UIBlur";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "./icons";
import { SHEET_DETACHED_INSET, SHEET_MAX_HEIGHT_RATIO } from "@/utils";
import { UIPressable } from "./UIPressable";
import { UIText } from "./UIText";

export type UIBottomSheetProps = {
  ref: Ref<BottomSheetModal>;
  title?: string;
  /** shows a back chevron left of the title, e.g. to leave a nested step */
  onBackPress?: () => void;
  backLabel?: string;
  /** when set, swiping down is off and a backdrop tap calls this instead of closing, e.g. to confirm discarding a form */
  onDismissAttempt?: () => void;
  /** off for a sheet whose pages change its height: gorhom's dim flashes for a frame as it grows (gorhom #436);
   * the clear backdrop still closes the sheet on a tap outside */
  isDimmed?: boolean;
  /** a card floating off the screen's edges, over the tab bar */
  isDetached?: boolean;
  children: ReactNode;
} & Omit<BottomSheetModalProps, "children">;

const renderBackground = ({ style }: BottomSheetBackgroundProps) => (
  <UIBlur intensity={80} tint="dark" style={[style, styles.background]} />
);

export const UIBottomSheet = ({
  ref,
  title,
  onBackPress,
  backLabel,
  onDismissAttempt,
  isDimmed = true,
  isDetached = false,
  children,
  ...props
}: UIBottomSheetProps) => {
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const renderBackdrop = (backdropProps: BottomSheetBackdropProps) => (
    <BottomSheetBackdrop
      {...backdropProps}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={0.5}
      // a clear fill, not opacity 0: iOS sends no taps to a view at opacity 0
      style={isDimmed ? undefined : styles.clearBackdrop}
      // "none" drops the tap gesture and onPress with it; snapping to the open index 0 is a no-op that keeps both
      pressBehavior={onDismissAttempt ? 0 : "close"}
      onPress={onDismissAttempt}
    />
  );
  // the title lives in the handle so dynamic sizing measures it
  const renderHandle = (handleProps: BottomSheetHandleProps) => (
    <BottomSheetHandle
      {...handleProps}
      style={styles.handle}
      indicatorStyle={styles.indicator}
    >
      {title && onBackPress ? (
        // the whole chevron and title go back, not only the small chevron
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBackPress}
          hitSlop={12}
          style={styles.titleRow}
        >
          <Icon name="chevron-left" size={24} />
          <UIText size="lg" weight="semibold">
            {title}
          </UIText>
        </UIPressable>
      ) : title ? (
        <View style={styles.titleRow}>
          <UIText size="lg" weight="semibold">
            {title}
          </UIText>
        </View>
      ) : null}
    </BottomSheetHandle>
  );

  return (
    <BottomSheetModal
      ref={ref}
      backdropComponent={renderBackdrop}
      enablePanDownToClose={!onDismissAttempt}
      // a sideways swipe fails the sheet's pan, so horizontal rows inside (filter chips, photos) scroll on Android
      activeOffsetY={[-1, 1]}
      failOffsetX={[-5, 5]}
      handleComponent={renderHandle}
      // a detached card floats over the map, which would show through the blur in patches: gorhom's own plain fill
      backgroundComponent={isDetached ? undefined : renderBackground}
      backgroundStyle={isDetached ? styles.solid : undefined}
      detached={isDetached}
      bottomInset={isDetached ? SHEET_DETACHED_INSET : 0}
      style={isDetached ? styles.detached : undefined}
      maxDynamicContentSize={height * SHEET_MAX_HEIGHT_RATIO}
      // a keyboard can push the sheet up; it stops below the status bar
      topInset={top}
      {...props}
    >
      {children}
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create((theme) => ({
  clearBackdrop: {
    backgroundColor: "transparent",
  },
  // strong blur of the screen behind, tinted so the sheet still reads as a surface
  background: {
    overflow: "hidden",
    // iOS blurs what's behind for real, which read too see-through; Android shows only this fill
    backgroundColor:
      Platform.OS === "ios" ? theme.colors.surface85 : theme.colors.surface,
    borderTopLeftRadius: theme.vs(28),
    borderTopRightRadius: theme.vs(28),
  },
  solid: { backgroundColor: theme.colors.surface },
  detached: {
    marginHorizontal: theme.s(12),
    borderRadius: theme.vs(28),
    overflow: "hidden",
  },
  // the title lines up with the sheets' 8pt content inset
  handle: {
    paddingVertical: 10,
    paddingHorizontal: theme.s(8),
  },
  indicator: {
    backgroundColor: theme.colors.white40,
    width: theme.s(36),
  },
  titleRow: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
    paddingTop: theme.vs(12),
  },
}));
