import {
  type MenuAction,
  MenuView,
  type NativeActionEvent,
} from "@react-native-menu/menu";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { s } from "@/theme/scale";
import { Icon, UIPressable, UIText } from "@/ui";
import { CONVERSATION_SWIPE_ACTION_WIDTH } from "@/utils";

type ConversationSwipeActionsProps = {
  /** the row's shift, from ReanimatedSwipeable's renderRightActions */
  translation: SharedValue<number>;
  isPinned: boolean;
  onPinPress: () => void;
  isMuted: boolean;
  onMutePress: () => void;
  deleteActions: MenuAction[];
  onDeleteAction: (event: NativeActionEvent) => void;
};

// Pin, Mute and Delete, each an icon over a short label, which a swipe on a chat reveals: flush,
// full-height blocks beside the sliding row instead of under it, so the see-through row never shows them
export const ConversationSwipeActions = ({
  translation,
  isPinned,
  onPinPress,
  isMuted,
  onMutePress,
  deleteActions,
  onDeleteAction,
}: ConversationSwipeActionsProps) => {
  const { t } = useTranslation();
  // scaled on the JS thread: the styles below run on the UI thread, which cannot call scale
  const width = s(CONVERSATION_SWIPE_ACTION_WIDTH) * 3;
  // the blocks start stacked at the screen's edge and fan out as the row slides, as in iOS Mail: Pin
  // keeps to the row's edge, each block after it moves a third slower, and all meet when fully open
  const pinStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translation.value + width }],
  }));
  const muteStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: ((translation.value + width) * 2) / 3 }],
  }));
  const deleteStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (translation.value + width) / 3 }],
  }));

  return (
    <View style={styles.actions}>
      <Animated.View style={pinStyle}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t(isPinned ? "chat.unpin" : "chat.pin")}
          onPress={onPinPress}
          style={styles.action("pin")}
        >
          <Icon
            name="pin"
            size={22}
            uniProps={(theme) => ({ color: theme.colors.lavender })}
          />
          <UIText
            size="xxs"
            weight="semibold"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.label("pin")}
          >
            {t(isPinned ? "chat.unpin" : "chat.pin")}
          </UIText>
        </UIPressable>
      </Animated.View>
      <Animated.View style={muteStyle}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t(isMuted ? "chat.unmute" : "chat.mute")}
          onPress={onMutePress}
          style={styles.action("mute")}
        >
          <Icon
            name={isMuted ? "bell" : "bell-off"}
            size={22}
            uniProps={(theme) => ({ color: theme.colors.amber })}
          />
          <UIText
            size="xxs"
            weight="semibold"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.label("mute")}
          >
            {t(isMuted ? "chat.unmuteShort" : "chat.muteShort")}
          </UIText>
        </UIPressable>
      </Animated.View>
      <Animated.View style={deleteStyle}>
        <MenuView actions={deleteActions} onPressAction={onDeleteAction}>
          {/* the menu takes the tap; the block only draws it */}
          <View
            pointerEvents="none"
            accessibilityLabel={t("chat.delete")}
            style={styles.action("delete")}
          >
            <Icon name="trash" size={22} />
            <UIText
              size="xxs"
              weight="semibold"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.label("delete")}
            >
              {t("chat.delete")}
            </UIText>
          </View>
        </MenuView>
      </Animated.View>
    </View>
  );
};

// Pin and Mute are tinted in their colour, so solid red Delete is the one that stands out
const styles = StyleSheet.create((theme) => ({
  actions: {
    flexDirection: "row",
  },
  action: (kind: "pin" | "mute" | "delete") => ({
    width: theme.s(CONVERSATION_SWIPE_ACTION_WIDTH),
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.vs(4),
    paddingHorizontal: theme.s(4),
    // the last block rounds off the strip at the screen's edge
    borderTopRightRadius: kind === "delete" ? theme.vs(12) : 0,
    borderBottomRightRadius: kind === "delete" ? theme.vs(12) : 0,
    backgroundColor:
      kind === "pin"
        ? theme.colors.purpleOnInk
        : kind === "mute"
          ? theme.colors.amberOnInk
          : theme.colors.red,
  }),
  label: (kind: "pin" | "mute" | "delete") => ({
    color:
      kind === "pin"
        ? theme.colors.lavender
        : kind === "mute"
          ? theme.colors.amber
          : theme.colors.white,
  }),
}));
