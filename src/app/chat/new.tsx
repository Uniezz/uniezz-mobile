import { zodResolver } from "@hookform/resolvers/zod";
import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams } from "expo-router";
import { usePostHog } from "posthog-react-native";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Keyboard, LayoutChangeEvent, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { CreateGroupFormValues, SearchFormValues } from "@/@types";
import { RowPickerItem } from "@/components";
import {
  useAddChatMembers,
  useChatMemberCandidates,
  useCreateChatGroup,
} from "@/hooks";
import {
  addGroupMembersSchema,
  createGroupSchema,
  listSearchSchema,
} from "@/schemas";
import {
  Icon,
  UIAvatar,
  UIButton,
  UICollapsingHeader,
  UIEmpty,
  UIIconButton,
  UIInput,
  UIPage,
  UIQueryError,
  UISearchOverlay,
  UIText,
  UIUniversityLogo,
  UISkeletonRow,
  UIRollingNumber,
} from "@/ui";
import {
  apiErrorKey,
  authorName,
  captureAction,
  isActiveChatStudent,
  toSearchQuery,
  studentSubtitle,
} from "@/utils";

// creates a group, or with a groupId adds people to that group
export default function NewGroupScreen() {
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  const isAdding = Boolean(groupId);
  const { t } = useTranslation();
  const posthog = usePostHog();
  const { createGroup, isPending: isCreating } = useCreateChatGroup();
  const { addMembers, isPending: isAddingMembers } = useAddChatMembers(
    groupId ?? "",
  );
  const { control: searchControl, handleSubmit: handleSearchFormSubmit } =
    useForm<SearchFormValues>({
      resolver: zodResolver(listSearchSchema),
      defaultValues: { search: "" },
    });
  const [query, setQuery] = useState("");
  // the header floats over the page; the pinned name field and heading start below it, so it keeps its size
  const [headerHeight, setHeaderHeight] = useState(0);
  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useChatMemberCandidates(toSearchQuery(query), groupId);
  const students = (
    data?.pages.flatMap((page) => page.items ?? []) ?? []
  ).filter(isActiveChatStudent);
  const {
    control,
    handleSubmit,
    formState: { isValid },
  } = useForm<CreateGroupFormValues>({
    resolver: zodResolver(isAdding ? addGroupMembersSchema : createGroupSchema),
    defaultValues: { groupName: "", members: [] },
    mode: "onChange",
  });
  // the heading count and the rows both follow the picked students
  const members = useWatch({ control, name: "members" });

  const { bottom: bottomInset } = useSafeAreaInsets();
  const handleBackPress = () => router.back();
  // the field only exists while the keyboard is up, as on the feed; blurring it closes it, the results stay
  const [isSearching, setIsSearching] = useState(false);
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
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleCreatePress = handleSubmit(
    async ({ groupName, members: picked }) => {
      try {
        if (groupId) {
          await addMembers(picked);
          router.back();
          return;
        }
        const { id } = await createGroup({
          name: groupName,
          memberIds: picked,
        });
        // replaces this form, so back from the new group returns to the chat list
        router.replace({ pathname: "/chat/[id]", params: { id } });
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    },
    () => captureAction(posthog, "group_form", "validation_failed"),
  );

  // pinned above the list: only the people rows scroll
  const top = (
    <View style={styles.top(headerHeight)}>
      {isAdding ? null : (
        <>
          <Controller
            control={control}
            name="groupName"
            render={({ field, fieldState }) => (
              <UIInput
                captionText={t("app.groupName")}
                placeholder={t("app.groupPlaceholder")}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                errorText={
                  fieldState.error?.message && t(fieldState.error.message)
                }
                maxChars={80}
              />
            )}
          />
        </>
      )}
      <View style={styles.peopleHeading}>
        {/* adding to a group, the screen title already says it */}
        <UIText size="md" weight="semibold" style={styles.grow}>
          {isAdding ? "" : t("app.addPeople")}
        </UIText>
        {members.length > 0 ? (
          <UIRollingNumber
            value={t("chat.selected", { count: members.length })}
            size="sm"
            weight="medium"
            color="link"
          />
        ) : null}
      </View>
    </View>
  );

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
        title={t(isAdding ? "app.addPeople" : "chat.action")}
        isCompact={false}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      />
      {top}
      <Controller
        control={control}
        name="members"
        render={({ field }) => (
          <FlashList
            data={students}
            extraData={field.value}
            // on by default, it keeps the picked row in place when a search is cleared and the rows above
            // it return, so the list opens scrolled down to it
            maintainVisibleContentPosition={{ disabled: true }}
            keyExtractor={(student) => student.id}
            // a tap beside the field closes the keyboard; scrolling keeps it, to pick while typing
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            onEndReached={handleEndReached}
            ListEmptyComponent={
              isPending ? (
                <UISkeletonRow count={8} />
              ) : isError ? (
                <UIQueryError message={t("apiState.error")} onRetry={refetch} />
              ) : null
            }
            ListFooterComponent={
              isFetchingNextPage ? (
                <UISkeletonRow />
              ) : isAdding ? null : (
                <UIText size="sm" color="secondary" style={styles.hint}>
                  {t("app.minimumMembers")}
                </UIText>
              )
            }
            renderItem={({ item: student, index }) => {
              const isSelected = field.value.includes(student.id);
              const isLast = index === students.length - 1;
              const handleRowPress = () =>
                field.onChange(
                  isSelected
                    ? field.value.filter((id) => id !== student.id)
                    : [...field.value, student.id],
                );
              return (
                <RowPickerItem
                  appearance="plain"
                  isMultiple
                  isSelected={isSelected}
                  isLast={isLast}
                  onPress={handleRowPress}
                  item={{
                    leading: (
                      <UIAvatar
                        imageSrc={student.avatarUrl}
                        frame={student.style?.frame}
                      />
                    ),
                    topText: authorName(student) || t("apiState.student"),
                    staff: student,
                    bottomLeading: (
                      <UIUniversityLogo id={student.universityId} size="xxs" />
                    ),
                    bottomText: studentSubtitle(student),
                  }}
                />
              );
            }}
          />
        )}
      />
      {/* beside the list, not inside it, so the cat centres on the screen like every other empty state */}
      {!isPending && !isError && students.length === 0 ? (
        <UIEmpty isScreenCentred message={t("students.noResults")} />
      ) : null}
      {/* rides above the keyboard; UIPage's home-indicator gap is dropped while it's open. The search
          overlay's keyboard leaves it in place: it would rise under the search bar */}
      <KeyboardStickyView
        enabled={!isSearching}
        offset={{ opened: bottomInset }}
        style={styles.footer}
      >
        <UIButton
          radius="sm"
          size="rg"
          accessibilityRole="button"
          disabled={!isValid}
          loading={isCreating || isAddingMembers}
          onPress={handleCreatePress}
          style={styles.create}
        >
          <Icon
            name="users"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.ink })}
          />
          <UIText size="rg" weight="semibold" color="black">
            {t(isAdding ? "chat.addToGroup" : "app.createGroup")}
          </UIText>
        </UIButton>
      </KeyboardStickyView>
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
            placeholder={t("app.searchStudents")}
            submitLabel={t("topbar.search")}
          />
        )}
      />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  top: (headerHeight: number) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(8),
    paddingHorizontal: theme.s(16),
    gap: theme.vs(24),
  }),
  list: {
    paddingTop: theme.vs(12),
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(16),
  },
  peopleHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  grow: {
    flex: 1,
  },
  hint: {
    paddingTop: theme.vs(4),
  },
  footer: {
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    paddingBottom: theme.vs(12),
  },
  create: {
    flexDirection: "row",
    gap: theme.s(8),
  },
}));
