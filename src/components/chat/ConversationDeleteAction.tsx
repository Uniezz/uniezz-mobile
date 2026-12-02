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
import { Icon } from "@/ui";
import { CONVERSATION_DELETE_WIDTH } from "@/utils";

type ConversationDeleteActionProps = {
  /** the row's shift, from ReanimatedSwipeable's renderRightActions */
  translation: SharedValue<number>;
  actions: MenuAction[];
  onPressAction: (event: NativeActionEvent) => void;
};

// the Delete a swipe on a chat reveals; it rides just beside the sliding row instead of under it, so the
// see-through row never shows it through
export const ConversationDeleteAction = ({
  translation,
  actions,
  onPressAction,
}: ConversationDeleteActionProps) => {
  const { t } = useTranslation();
  // scaled on the JS thread: the style below runs on the UI thread, which cannot call scale
  const width = s(CONVERSATION_DELETE_WIDTH);
  const followStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translation.value + width }],
  }));

  return (
    <Animated.View style={followStyle}>
      <MenuView actions={actions} onPressAction={onPressAction}>
        {/* the menu takes the tap; the button only draws it */}
        <View
          pointerEvents="none"
          accessibilityLabel={t("chat.delete")}
          style={styles.action}
        >
          <View style={styles.button}>
            <Icon name="trash" size={20} />
          </View>
        </View>
      </MenuView>
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the swipe's whole width; the red button keeps a gap from the row's text, rounded like the app's buttons
  action: {
    width: theme.s(CONVERSATION_DELETE_WIDTH),
    height: "100%",
    paddingLeft: theme.s(12),
    paddingVertical: theme.vs(6),
  },
  button: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.vs(12),
    backgroundColor: theme.colors.red,
  },
}));
