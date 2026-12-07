import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { StyleSheet } from "react-native-unistyles";
import { UIImage } from "@/ui";
import { previewImages } from "@/utils";

type PostMediaProps = {
  urls: string[];
  /** a double tap likes the post, as on Instagram; a single tap opens the photos */
  onDoubleTap: () => void;
};

export const PostMedia = ({ urls, onDoubleTap }: PostMediaProps) => {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const handleOpen = () => previewImages(urls, page);
  // the single tap waits out a possible second one, so a double tap never opens the photos
  const taps = Gesture.Exclusive(
    Gesture.Tap().numberOfTaps(2).runOnJS(true).onEnd(onDoubleTap),
    Gesture.Tap().runOnJS(true).onEnd(handleOpen),
  );

  return (
    <GestureDetector gesture={taps}>
      <View
        accessible
        accessibilityRole="imagebutton"
        accessibilityLabel={t("app.openImage")}
        onAccessibilityTap={handleOpen}
        style={styles.container}
        onLayout={handleLayout}
      >
        <ScrollView
          horizontal
          pagingEnabled
          bounces={false}
          overScrollMode="never"
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
        >
          {urls.map((url) => (
            <UIImage
              key={url}
              source={{ uri: url }}
              fallback={undefined}
              contentFit="cover"
              style={styles.image(width)}
            />
          ))}
        </ScrollView>
        {urls.length > 1 ? (
          <View style={styles.dots}>
            {urls.map((url, index) => (
              <View key={url} style={styles.dot(index === page)} />
            ))}
          </View>
        ) : null}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create((theme) => ({
  // a square across the screen, past the page's 16pt padding
  container: {
    aspectRatio: 1,
    marginHorizontal: -theme.s(16),
    overflow: "hidden",
    backgroundColor: theme.colors.surface60,
  },
  image: (width: number) => ({
    width,
    height: "100%",
  }),
  dots: {
    position: "absolute",
    bottom: theme.vs(10),
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
    paddingVertical: theme.vs(5),
    paddingHorizontal: theme.s(8),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.ink40,
  },
  dot: (active: boolean) => ({
    width: theme.vs(6),
    height: theme.vs(6),
    borderRadius: theme.vs(3),
    backgroundColor: active ? theme.colors.white : theme.colors.white40,
  }),
}));
