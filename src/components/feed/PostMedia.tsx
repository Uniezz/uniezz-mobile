import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIPressable, UIImage } from "@/ui";
import { previewImages } from "@/utils";

type PostMediaProps = {
  urls: string[];
};

export const PostMedia = ({ urls }: PostMediaProps) => {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const handleImagePress = (index: number) => previewImages(urls, index);

  if (urls.length <= 1) {
    const url = urls[0];
    if (!url) return null;
    return (
      <UIPressable
        accessibilityRole="imagebutton"
        accessibilityLabel={t("app.openImage")}
        onPress={() => handleImagePress(0)}
        style={styles.container}
      >
        <UIImage
          source={{ uri: url }}
          fallback={undefined}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      </UIPressable>
    );
  }

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <ScrollView
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
      >
        {urls.map((url, index) => (
          <UIPressable
            key={url}
            accessibilityRole="imagebutton"
            accessibilityLabel={t("app.openImage")}
            onPress={() => handleImagePress(index)}
            style={styles.image(width)}
          >
            <UIImage
              source={{ uri: url }}
              fallback={undefined}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          </UIPressable>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {urls.map((url, index) => (
          <View key={url} style={styles.dot(index === page)} />
        ))}
      </View>
    </View>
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
