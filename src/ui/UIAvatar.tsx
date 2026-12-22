import { Image } from "expo-image";
import { View, ViewProps } from "react-native";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { AVATAR_FRAMES } from "@/utils";

type UIAvatarProps = UnistylesVariants<typeof styles> & {
  imageSrc?: string | number | null;
  /** the key of the frame the student bought; it fills the avatar's square and the photo shrinks inside it */
  frame?: string | null;
  /** a GIF plays; elsewhere it shows its first frame */
  isAnimated?: boolean;
} & ViewProps;

const FALLBACK_AVATAR = require("../../assets/profile-cat.png");

export const UIAvatar = ({
  imageSrc,
  color,
  size,
  style,
  rounded,
  frame,
  isAnimated = false,
  ...props
}: UIAvatarProps) => {
  styles.useVariants({ size, color, rounded });
  const frameSource = frame ? AVATAR_FRAMES[frame] : undefined;
  return (
    <View style={[styles.avatar, styles.container, style]} {...props}>
      <Image
        style={[styles.container, styles.photo, frameSource && styles.framed]}
        cachePolicy={"memory-disk"}
        recyclingKey={typeof imageSrc === "string" ? imageSrc : undefined}
        contentFit="cover"
        autoplay={isAnimated}
        source={
          !imageSrc
            ? FALLBACK_AVATAR
            : typeof imageSrc === "number"
              ? imageSrc
              : { uri: imageSrc }
        }
      />
      {frameSource ? (
        <Image source={frameSource} style={styles.frame} pointerEvents="none" />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  avatar: {
    justifyContent: "center",
    alignItems: "center",
    variants: {
      rounded: {
        default: {},
        lg: {},
      },
      size: {
        //unistyles asks to do so :( https://unistyl.es/v3/references/variants/#defining-the-same-variant-across-multiple-styles
        xxs: {},
        xs: {},
        sm: {},
        default: {},
        lg: {},
        xl: {},
        xxl: {},
        hero: {},
      },
      color: {
        default: {},
        borderless: {},
      },
    },
  },
  // the hairline sits on the photo, so a frame around it does not get a second circle outside
  photo: {
    variants: {
      // here too, see above
      size: {
        xxs: {},
        xs: {},
        sm: {},
        default: {},
        lg: {},
        xl: {},
        xxl: {},
        hero: {},
      },
      rounded: {
        default: {},
        lg: {},
      },
      color: {
        default: {
          borderWidth: 1,
          borderColor: theme.colors.white10,
        },
        borderless: {},
      },
    },
  },
  // the frame pictures leave a hole of 84% of their side; nothing reaches past the avatar, so no list cuts it
  framed: { width: "84%", height: "84%" },
  frame: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  container: {
    variants: {
      size: {
        xxs: {
          width: theme.vs(20),
          height: theme.vs(20),
        },
        xs: {
          width: theme.vs(24),
          height: theme.vs(24),
        },
        sm: {
          width: theme.vs(32),
          height: theme.vs(32),
        },
        default: {
          width: theme.vs(40),
          height: theme.vs(40),
        },
        lg: {
          width: theme.vs(48),
          height: theme.vs(48),
        },
        xl: {
          width: theme.vs(64),
          height: theme.vs(64),
        },
        xxl: {
          width: theme.vs(112),
          height: theme.vs(112),
        },
        hero: {
          width: theme.vs(160),
          height: theme.vs(160),
        },
      },
      color: {
        // here too :(  https://unistyl.es/v3/references/variants/#defining-the-same-variant-across-multiple-styles
        default: {},
        borderless: {},
      },
      rounded: {
        default: { borderRadius: theme.vs(999) },
        lg: { borderRadius: theme.vs(10) },
      },
    },
  },
}));
