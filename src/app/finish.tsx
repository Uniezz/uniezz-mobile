import { useFinishLogin } from "@/hooks";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UISpinner } from "@/ui";

export default function FinishLoginScreen(): React.JSX.Element {
  const { code, error, linkCode } = useLocalSearchParams<{
    code?: string;
    error?: string;
    linkCode?: string;
  }>();
  useFinishLogin(code, error, linkCode);

  return (
    <View style={styles.container}>
      <UISpinner />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.ink,
  },
}));
