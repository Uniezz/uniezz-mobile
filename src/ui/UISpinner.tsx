import { ActivityIndicator, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";

const ThemedSpinner = withUnistyles(ActivityIndicator);

type UISpinnerProps = {
  /** dark on a white fill, such as a send button; light everywhere else */
  tone?: "light" | "dark";
  /** dims and covers its parent, such as a photo that is still uploading */
  cover?: boolean;
};

export const UISpinner = ({
  tone = "light",
  cover = false,
}: UISpinnerProps) => {
  const spinner = (
    <ThemedSpinner
      uniProps={(theme) => ({
        color: tone === "dark" ? theme.colors.ink : theme.colors.white,
      })}
    />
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
  cover: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink50,
  },
}));
