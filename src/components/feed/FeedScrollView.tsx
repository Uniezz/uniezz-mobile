import { Platform, ScrollView, ScrollViewProps } from "react-native";
import { ScrollViewMarker } from "react-native-screens/experimental";
import { StyleSheet } from "react-native-unistyles";

// the feed list's scroll view, for FlashList's renderScrollComponent: marked, so iOS 26 shrinks the tab bar as
// it scrolls down. The marker needs the scroll view as its direct child: FlashList's own wrapper is not one,
// and Android's pull-to-refresh wraps it too, which crashes there
export const FeedScrollView = (props: ScrollViewProps) =>
  Platform.OS === "ios" ? (
    <ScrollViewMarker style={styles.marker}>
      <ScrollView {...props} />
    </ScrollViewMarker>
  ) : (
    <ScrollView {...props} />
  );

const styles = StyleSheet.create({
  marker: { flex: 1 },
});
