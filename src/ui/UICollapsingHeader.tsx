import { useState, type ReactNode } from "react";
import { LayoutChangeEvent, View, Platform } from "react-native";
import { EaseView } from "react-native-ease";
import { UIBlur } from "./UIBlur";
import { StyleSheet } from "react-native-unistyles";
import {
  HEADER_COLLAPSE_HEIGHT,
  HEADER_ROW_LIFT,
  HEADER_TITLE_LIFT,
  HEADER_TITLE_ORIGIN,
  HEADER_TITLE_SCALE,
  HEADER_TRANSITION,
} from "@/utils";
import { Icon } from "./icons";
import { UIIconButton } from "./UIIconButton";
import { UIText } from "./UIText";

type UICollapsingHeaderProps = {
  title: string;
  /** small line above the title; hidden once compact */
  subtitle?: string;
  /** compact once the list is scrolled: blurred backdrop, no subtitle, smaller title */
  isCompact: boolean;
  /** shows a back button before the title */
  onBackPress?: () => void;
  backLabel?: string;
  /** buttons after the title */
  actions?: ReactNode;
  /** pinned under the title row, e.g. filter chips; full width, so a horizontal scroller reaches the screen edges */
  children?: ReactNode;
  /** pinned just below the header without counting in its height, e.g. one page's own tabs:
   * it fades in and out with isAccessoryShown, and the compact blur reaches over it as one */
  accessory?: ReactNode;
  isAccessoryShown?: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
};

// a screen's pinned large-title header; switches between resting and compact with native (react-native-ease) animations
export const UICollapsingHeader = ({
  title,
  subtitle,
  isCompact,
  onBackPress,
  backLabel,
  actions,
  children,
  accessory,
  isAccessoryShown = true,
  onLayout,
}: UICollapsingHeaderProps) => {
  const [accessoryHeight, setAccessoryHeight] = useState(0);
  const handleAccessoryLayout = (event: LayoutChangeEvent) => {
    setAccessoryHeight(event.nativeEvent.layout.height);
  };
  // only a subtitle leaves room above the buttons for the row to rise into
  const rowLift = subtitle ? HEADER_ROW_LIFT : 0;
  // with a subtitle the title sits on the buttons' bottom edge and lifts to their centre when compact;
  // without one it is centred on them from the start
  const titleLift = subtitle ? HEADER_TITLE_LIFT : 0;
  // the compact backdrop slides up by this much
  const backdropLift = HEADER_COLLAPSE_HEIGHT - HEADER_ROW_LIFT + rowLift;
  // one blur down to the accessory's bottom, also once slid up: two blurs would show a seam
  const backdropExtension =
    accessory && isAccessoryShown ? accessoryHeight + backdropLift : 0;

  return (
    <View style={styles.header(Boolean(children))} onLayout={onLayout}>
      {/* slides up rather than shrinking: Ease animates transforms, not layout; its top stays off-screen */}
      <EaseView
        animate={{
          opacity: isCompact ? 1 : 0,
          translateY: isCompact ? -backdropLift : 0,
        }}
        transition={HEADER_TRANSITION}
        style={styles.backdrop(backdropExtension)}
      >
        <UIBlur intensity={50} tint="dark" style={styles.blur} />
      </EaseView>
      <EaseView
        animate={{ translateY: isCompact ? -rowLift : 0 }}
        transition={HEADER_TRANSITION}
        style={styles.row(Boolean(subtitle))}
      >
        {onBackPress ? (
          <UIIconButton
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            onPress={onBackPress}
          >
            <Icon name="arrow-left" size={20} />
          </UIIconButton>
        ) : null}
        <View style={styles.title}>
          {subtitle ? (
            <EaseView
              animate={{
                opacity: isCompact ? 0 : 1,
                translateY: isCompact ? -4 : 0,
              }}
              transition={HEADER_TRANSITION}
            >
              <UIText size="sm" weight="medium" color="secondary">
                {subtitle}
              </UIText>
            </EaseView>
          ) : null}
          <EaseView
            animate={{
              translateY: isCompact ? -titleLift : 0,
              scale: isCompact ? HEADER_TITLE_SCALE : 1,
            }}
            transition={HEADER_TRANSITION}
            transformOrigin={HEADER_TITLE_ORIGIN}
          >
            <UIText size="xl" weight="bold" numberOfLines={1} style={styles.h1}>
              {title}
            </UIText>
          </EaseView>
        </View>
        {actions}
      </EaseView>
      {children ? <View style={styles.below}>{children}</View> : null}
      {accessory ? (
        <View style={styles.accessorySlot} pointerEvents="box-none">
          <EaseView
            animate={{ opacity: isAccessoryShown ? 1 : 0 }}
            transition={HEADER_TRANSITION}
            pointerEvents={isAccessoryShown ? "box-none" : "none"}
            style={styles.accessory}
            onLayout={handleAccessoryLayout}
          >
            {accessory}
          </EaseView>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  header: (hasChildren: boolean) => ({
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    // only the buttons take touches; the strip the row vacates when compact passes them to the list
    pointerEvents: "box-none",
    paddingTop: rt.insets.top + theme.vs(4),
    paddingHorizontal: theme.s(16),
    paddingBottom: hasChildren ? 0 : theme.vs(12),
  }),
  row: (hasSubtitle: boolean) => ({
    flexDirection: "row",
    alignItems: hasSubtitle ? "flex-end" : "center",
    gap: theme.s(8),
  }),
  // cancels the header's side padding, so the content runs edge to edge
  below: {
    marginTop: theme.vs(12),
    marginHorizontal: -theme.s(16),
  },
  backdrop: (extension: number) => ({
    ...StyleSheet.absoluteFillObject,
    bottom: -extension,
  }),
  // a zero-height line at the header's bottom, edge to edge: the accessory hangs from it, so the
  // header's height (and every list's padding) stays the same
  accessorySlot: {
    height: 0,
    marginHorizontal: -theme.s(16),
  },
  accessory: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  // light tint, so content stays visible, blurred, as it passes under the header
  blur: {
    flex: 1,
    // Android has no real blur: an opaque fill, so nothing scrolls through
    backgroundColor:
      Platform.OS === "android" ? theme.colors.ink : theme.colors.ink40,
  },
  title: {
    flex: 1,
    gap: theme.vs(4),
  },
  h1: {
    // match Meet/Chat tab titles (xl / 30pt)
    lineHeight: theme.vs(30),
  },
}));
