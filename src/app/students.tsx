import { zodResolver } from "@hookform/resolvers/zod";
import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { SearchFormValues } from "@/@types";
import { StudentRow } from "@/components/meet";
import { useProfileSearch } from "@/hooks";
import { listSearchSchema } from "@/schemas";
import {
  Icon,
  UICollapsingHeader,
  UIEmpty,
  UIIconButton,
  UIPage,
  UIQueryError,
  UISearchOverlay,
  UISkeletonRow,
} from "@/ui";
import { HEADER_COMPACT_OFFSET } from "@/utils";

export default function StudentsScreen() {
  const { t } = useTranslation();
  // the list filters by `query`, applied only on submit; the search form holds the text being typed
  const { control: searchControl, handleSubmit: handleSearchFormSubmit } =
    useForm<SearchFormValues>({
      resolver: zodResolver(listSearchSchema),
      defaultValues: { search: "" },
    });
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // the header floats over the list; the list starts below it and turns the header compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProfileSearch(query);
  const students = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  const handleBackPress = () => router.back();
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsHeaderCompact(
      event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET,
    );
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  // the field only exists while the keyboard is up; blurring it closes it, the query stays
  const handleSearchPress = () => setIsSearching(true);
  const handleSearchClose = () => setIsSearching(false);
  const handleSearchSubmit = handleSearchFormSubmit(
    ({ search }) => {
      setQuery(search);
      Keyboard.dismiss();
    },
    // the API matches only words of 3+ letters; the overlay stays open to fix the text
    ({ search: field }) => {
      if (field?.message) toast.error(t(field.message));
    },
  );
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleRefresh = () => {
    setRefreshing(true);
    return refetch().finally(() => setRefreshing(false));
  };

  const headerActions = (
    <UIIconButton
      accessibilityRole="button"
      accessibilityLabel={t("topbar.search")}
      onPress={handleSearchPress}
    >
      <Icon name="search" size={20} />
    </UIIconButton>
  );

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("app.students")}
        isCompact={isHeaderCompact}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      />
      <FlashList
        data={students}
        // on by default, it keeps a row in place when a search changes the rows above it, so clearing
        // a search could leave the list scrolled down
        maintainVisibleContentPosition={{ disabled: true }}
        keyExtractor={(student) => student.id}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={styles.list(headerHeight)}
        overrideProps={{ style: styles.unclipped }}
        contentContainerStyle={styles.listContent}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleEndReached}
        ListEmptyComponent={
          isPending ? (
            <UISkeletonRow count={8} />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : null
        }
        ListFooterComponent={isFetchingNextPage ? <UISkeletonRow /> : null}
        renderItem={({ item }) => <StudentRow student={item} />}
      />
      {/* beside the list, not inside it, so the cat centres on the screen like every other empty state */}
      {!isPending && !isError && students.length === 0 ? (
        <UIEmpty isScreenCentred message={t("students.noResults")} />
      ) : null}
      <Controller
        control={searchControl}
        name="search"
        render={({ field: { value, onChange } }) => (
          <UISearchOverlay
            isOpen={isSearching}
            value={value}
            onChangeText={onChange}
            onSubmit={handleSearchSubmit}
            onClose={handleSearchClose}
            placeholder={t("students.search")}
            submitLabel={t("topbar.search")}
          />
        )}
      />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // starts under the floating header (UIPage already pads the status bar), so the refresh spinner does too;
  // the rows still show behind the header as they scroll up
  list: (headerHeight: number) => ({
    flex: 1,
    marginTop: Math.max(headerHeight - rt.insets.top, 0),
    overflow: "visible",
  }),
  // FlashList's inner scroll view clips on its own
  unclipped: { overflow: "visible" },
  listContent: {
    paddingTop: theme.vs(8),
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(40),
  },
}));
