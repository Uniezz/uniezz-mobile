import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import {
  SPINNER_SIZE,
  SPINNER_START,
  SPINNER_TRANSITION,
  SPINNER_TURN,
} from "@/utils";
import { Icon } from "./icons";

type UISpinnerProps = {
  /** dark on a white fill, such as a send button; light everywhere else */
  tone?: "light" | "dark";
  /** dims and covers its parent, such as a photo that is still uploading */
  cover?: boolean;
};

// the loader icon turning on the native animator, so it looks the same on iOS and Android
export const UISpinner = ({
  tone = "light",
  cover = false,
}: UISpinnerProps) => {
  const { t } = useTranslation();
  const spinner = (
    <EaseView
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("apiState.loading")}
      initialAnimate={SPINNER_START}
      animate={SPINNER_TURN}
      transition={SPINNER_TRANSITION}
      style={styles.spinner}
    >
      <Icon
        name="loader-circle"
        size={SPINNER_SIZE}
        uniProps={(theme) => ({
          color: tone === "dark" ? theme.colors.ink : theme.colors.white,
        })}
      />
    </EaseView>
  );
  return cover ? (
    <View style={styles.cover} pointerEvents="none">
      {spinner}
    </View>
  ) : (
    spinner
  );
};

const styles = StyleSheet.create((theme) => ({
  spinner: {
    alignSelf: "center",
  },
  cover: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink50,
  },
}));
