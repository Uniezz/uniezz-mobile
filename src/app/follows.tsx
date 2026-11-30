import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { View } from "react-native";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
} from "react-native-pager-view";
import { StyleSheet } from "react-native-unistyles";
import type { FollowList } from "@/@types";
import { FollowsList } from "@/components/profile";
import { UICollapsingHeader, UIPage, UISubTabs } from "@/ui";
import { FOLLOW_LISTS, HEADER_COMPACT_OFFSET } from "@/utils";

// followers and following of a student; without an id, of the signed-in student.
// The tabs and a swipe both change the page, as on FAQ
export default function FollowsScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    list?: FollowList;
  }>();
  const [tabIndex, setTabIndex] = useState(params.list === "following" ? 1 : 0);
  const pagerRef = useRef<PagerView>(null);
  const scrollOffsets = useRef<number[]>([0, 0]);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);

  const handleBackPress = () => router.back();
  const handlePageScroll =
    (index: number) => (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = event.nativeEvent.contentOffset.y;
      scrollOffsets.current[index] = offset;
      if (index === tabIndex) {
        setIsHeaderCompact(offset > HEADER_COMPACT_OFFSET);
      }
    };
  const handleFollowersScroll = handlePageScroll(0);
  const handleFollowingScroll = handlePageScroll(1);
  const handleHeaderLayout = (event: LayoutChangeEvent) =>
    setHeaderHeight(event.nativeEvent.layout.height);
  const handlePageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    setTabIndex(index);
    setIsHeaderCompact(
      (scrollOffsets.current[index] ?? 0) > HEADER_COMPACT_OFFSET,
    );
  };
  const handleTabPress = (index: number) => pagerRef.current?.setPage(index);

  return (
    <UIPage>
      <UICollapsingHeader
        title={params.name || t(`follows.${FOLLOW_LISTS[tabIndex]}`)}
        isCompact={isHeaderCompact}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        onLayout={handleHeaderLayout}
      >
        {/* pinned in the header, as on FAQ, so the rows never scroll over them */}
        <UISubTabs
          items={FOLLOW_LISTS.map((item) => t(`follows.${item}`))}
          selectedItemIndex={tabIndex}
          onPress={handleTabPress}
        />
      </UICollapsingHeader>
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={tabIndex}
        onPageSelected={handlePageSelected}
      >
        <View key="followers" style={styles.pager}>
          <FollowsList
            list="followers"
            profileId={params.id}
            headerHeight={headerHeight}
            onScroll={handleFollowersScroll}
          />
        </View>
        <View key="following" style={styles.pager}>
          <FollowsList
            list="following"
            profileId={params.id}
            headerHeight={headerHeight}
            onScroll={handleFollowingScroll}
          />
        </View>
      </PagerView>
    </UIPage>
  );
}

const styles = StyleSheet.create({
  pager: { flex: 1 },
});
