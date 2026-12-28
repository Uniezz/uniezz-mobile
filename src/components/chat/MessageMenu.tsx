import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { type LayoutChangeEvent, ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import type { ChatReactionEmoji } from "@/@types";
import { CHAT_REACTION_EMOJIS } from "@/utils";
import { closeMessageMenu, useMessageMenuStore } from "@/store";
import { Icon, UIBlur, UIPressable, UIText } from "@/ui";

// the long-press menu over a message, as in Telegram: the screen blurs, the bubble stays where it was,
// the reactions sit above it and the actions below. Mounted once by the chat screen, opened with openMessageMenu
export const MessageMenu = () => {
  const { t } = useTranslation();
  const { menu } = useMessageMenuStore();
  // the column's height, once laid out, keeps it on screen near the top and bottom
  const [height, setHeight] = useState(0);
  const handleLayout = (event: LayoutChangeEvent) =>
    setHeight(event.nativeEvent.layout.height);
  const handleClose = () => {
    closeMessageMenu();
    setHeight(0);
  };
  const handleReact = (emoji: ChatReactionEmoji) => {
    handleClose();
    menu?.onReact(emoji);
  };
  const handleAction = (id: string) => {
    handleClose();
    menu?.onAction(id);
  };
  // leaving the chat closes it
  useEffect(() => closeMessageMenu, []);

  return (
    // a layer over the chat screen: a modal took the focus, and the keyboard came back on closing. It goes at
    // once: a fade out lay over the composer and the keyboard an action such as Edit brings up
    menu ? (
      <Animated.View entering={FadeIn.duration(150)} style={styles.layer}>
        <UIPressable
          accessibilityRole="button"
          accessibilityLabel={t("app.close")}
          haptic={false}
          onPress={handleClose}
          style={styles.backdrop}
        >
          <UIBlur intensity={40} tint="dark" style={styles.blur} />
        </UIPressable>
        <View
          onLayout={handleLayout}
          pointerEvents="box-none"
          style={styles.column(menu.frame.y, height)}
        >
          <View style={styles.side(menu.isMine, menu.frame)}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.reactions}
              contentContainerStyle={styles.reactionsRow}
            >
              {CHAT_REACTION_EMOJIS.map((emoji) => (
                <UIPressable
                  key={emoji}
                  accessibilityRole="button"
                  accessibilityLabel={emoji}
                  accessibilityState={{ selected: emoji === menu.myEmoji }}
                  haptic="selection"
                  onPress={() => handleReact(emoji)}
                  style={styles.emoji(emoji === menu.myEmoji)}
                >
                  <UIText size="title1" emoji>
                    {emoji}
                  </UIText>
                </UIPressable>
              ))}
            </ScrollView>
          </View>
          <View pointerEvents="none" style={styles.preview(menu.frame)}>
            {menu.preview}
          </View>
          <View style={styles.side(menu.isMine, menu.frame)}>
            <View style={styles.actions}>
              {menu.actions.map((action) => (
                <UIPressable
                  key={action.id}
                  accessibilityRole="button"
                  accessibilityLabel={action.title}
                  haptic="selection"
                  onPress={() => handleAction(action.id)}
                  style={styles.action}
                >
                  <UIText
                    size="md"
                    color={action.isDestructive ? "error" : "white"}
                  >
                    {action.title}
                  </UIText>
                  <Icon
                    name={action.icon}
                    size={20}
                    uniProps={(theme) => ({
                      color: action.isDestructive
                        ? theme.colors.red
                        : theme.colors.white,
                    })}
                  />
                </UIPressable>
              ))}
            </View>
          </View>
        </View>
      </Animated.View>
    ) : null
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  layer: StyleSheet.absoluteFillObject,
  backdrop: StyleSheet.absoluteFillObject,
  blur: {
    ...StyleSheet.absoluteFillObject,
    // on Android, with no blur, this alone dims the thread
    backgroundColor: theme.colors.ink70,
  },
  // the reactions start a bar's height above the bubble; near an edge the whole column moves on screen
  column: (bubbleY: number, height: number) => {
    const top = bubbleY - theme.vs(52) - theme.vs(8);
    const min = rt.insets.top + theme.vs(8);
    const max = rt.screen.height - rt.insets.bottom - theme.vs(8) - height;
    return {
      position: "absolute",
      left: 0,
      right: 0,
      top: Math.max(min, Math.min(top, max)),
      gap: theme.vs(8),
      // hidden until measured, so it never jumps into place
      opacity: height ? 1 : 0,
    };
  },
  // the bar and the list line up with the bubble's outer edge
  side: (isMine: boolean, frame: { x: number; width: number }) => ({
    alignSelf: isMine ? "flex-end" : "flex-start",
    marginLeft: isMine ? 0 : frame.x,
    marginRight: isMine ? rt.screen.width - frame.x - frame.width : 0,
  }),
  // shortcut: a bubble taller than the screen is cut, scroll it when such messages get long
  preview: (frame: { x: number; width: number; height: number }) => ({
    marginLeft: frame.x,
    width: frame.width,
    height: frame.height,
    maxHeight: rt.screen.height * 0.5,
    overflow: "hidden",
  }),
  // seven emojis in sight, the rest a swipe away, as in Telegram
  reactions: {
    flexGrow: 0,
    maxWidth: Math.min(
      theme.s(6) * 2 + theme.s(40) * 7,
      rt.screen.width - theme.s(16),
    ),
    height: theme.vs(52),
    borderRadius: theme.vs(26),
    backgroundColor: theme.colors.surface,
  },
  reactionsRow: {
    alignItems: "center",
    paddingHorizontal: theme.s(6),
  },
  emoji: (isMine: boolean) => ({
    width: theme.s(40),
    height: theme.s(40),
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.s(20),
    backgroundColor: isMine ? theme.colors.white10 : undefined,
  }),
  actions: {
    width: theme.s(240),
    paddingVertical: theme.vs(6),
    borderRadius: theme.vs(14),
    backgroundColor: theme.colors.surface,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.s(16),
    paddingVertical: theme.vs(11),
  },
}));
