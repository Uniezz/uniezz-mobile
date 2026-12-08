import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { TEXT_REVEAL_ANIMATION } from "@/utils";

type UITextRevealProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// text rises out of a blur when it mounts, as the web landing's UITextReveal; a new `key` replays it
export const UITextReveal = ({ children, style }: UITextRevealProps) => (
  <Animated.View style={[style, TEXT_REVEAL_ANIMATION]}>
    {children}
  </Animated.View>
);
