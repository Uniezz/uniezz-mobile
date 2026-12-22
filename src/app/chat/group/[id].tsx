import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { MenuView, type NativeActionEvent } from "@react-native-menu/menu";
import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
} from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardController,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { vs } from "@/theme/scale";
import { toast } from "sonner-native";
import type { GroupSettingsFormValues } from "@/@types";
import {
  useChatConversation,
  useChatMembers,
  useLeaveChatGroup,
  useMyProfile,
  usePickChatGroupPhoto,
  useRemoveChatGroupPhoto,
  useRemoveChatMember,
  useUpdateChatGroup,
} from "@/hooks";
import { GroupMember } from "@/components/chat";
import { ReportSheet } from "@/components/report";
import { groupSettingsSchema } from "@/schemas";
import {
  Icon,
  UIAvatar,
  UIPressable,
  UISpinner,
  UIButton,
  UICollapsingHeader,
  UIIconButton,
  UIInput,
  UIPage,
  UIQueryError,
  UIGlass,
  UIText,
  UISkeletonRow,
  UIAlert,
  UIRollingNumber,
} from "@/ui";
import {
  apiErrorKey,
  GROUP_SAVE_BAR_HEIGHT,
  HEADER_COMPACT_OFFSET,
} from "@/utils";

// a group's details: its photo, name and description, its members, and leaving or reporting it
export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: profile } = useMyProfile();
  const { data: conversation } = useChatConversation(id);
  const {
    data: memberPages,
    isPending,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useChatMembers(id);
  const members = memberPages?.pages.flatMap((page) => page.items ?? []) ?? [];
  const isOwner = conversation?.myRole === "owner";
  const { update, isPending: isSaving } = useUpdateChatGroup(id);
  const {
    pickPhoto,
    isPending: isPhotoPending,
    pendingUri,
  } = usePickChatGroupPhoto(id);
  const { removePhoto, isPending: isRemovingPhoto } =
    useRemoveChatGroupPhoto(id);
  const reportRef = useRef<BottomSheetModal>(null);
  const {
    removeMember,
    isPending: isRemovingMember,
    removingUserId,
  } = useRemoveChatMember(id);
  const { leave, isPending: isLeaving } = useLeaveChatGroup(id);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isValid },
  } = useForm<GroupSettingsFormValues>({
    resolver: zodResolver(groupSettingsSchema),
    values: {
      groupName: conversation?.name ?? "",
      description: conversation?.description ?? "",
    },
    mode: "onChange",
  });
  // the header floats over the page; the name field starts below it and stays put while the members
  // scroll, so the header keeps its full size
  const [headerHeight, setHeaderHeight] = useState(0);

  const { bottom: bottomInset } = useSafeAreaInsets();
  const handleBackPress = () => router.back();
  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  // the page scrolls under the header, which shrinks over it as on the other pages
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIsHeaderCompact(
      event.nativeEvent.contentOffset.y > HEADER_COMPACT_OFFSET,
    );
  };
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };

  // an empty description removes it; values that did not change change nothing on the server
  const handleSavePress = handleSubmit(async ({ groupName, description }) => {
    try {
      const saved = await update({ name: groupName, description });
      reset({
        groupName: saved.name ?? groupName,
        description: saved.description ?? "",
      });
      toast.success(t("app.saved"));
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  });

  const handleReportPress = () => reportRef.current?.present();

  const handleAddPress = () =>
    router.push({ pathname: "/chat/new", params: { groupId: id } });

  // the alert takes the field's focus and iOS gives it back after, so the keyboard would close and reopen
  const handleRemovePress = async (userId: string, name: string) => {
    // one at a time: the member being removed spins
    if (isRemovingMember) return;
    await KeyboardController.dismiss();
    const confirmRemove = async () => {
      try {
        await removeMember(userId);
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    };
    UIAlert.show(t("chat.removeMemberTitle", { name }), undefined, [
      { text: t("postComposer.cancel"), style: "cancel" },
      { text: t("app.remove"), style: "destructive", onPress: confirmRemove },
    ]);
  };

  // the oldest member takes over an owner who leaves; the last one out deletes the group
  const handleLeavePress = async () => {
    await KeyboardController.dismiss();
    const confirmLeave = async () => {
      try {
        await leave();
        if (router.canDismiss()) router.dismissAll();
        router.navigate("/(tabs)/chat");
      } catch (error) {
        toast.error(t(apiErrorKey(error)));
      }
    };
    UIAlert.show(t("chat.leaveGroupTitle"), t("chat.leaveGroupDescription"), [
      { text: t("postComposer.cancel"), style: "cancel" },
      {
        text: t("chat.leaveGroup"),
        style: "destructive",
        onPress: confirmLeave,
      },
    ]);
  };

  const membersHeading = (
    <View style={styles.membersHeading}>
      <View style={styles.grow}>
        <UIRollingNumber
          // the whole group at once, before its members load; blocked and banned students are not listed
          value={t("chat.members", {
            count: conversation?.memberCount ?? members.length,
          })}
          size="md"
          weight="semibold"
        />
      </View>
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("app.addPeople")}
        onPress={handleAddPress}
      >
        <Icon name="plus" size={20} />
      </UIIconButton>
    </View>
  );

  // leaving sits in the header, red, as the one destructive action; a member who does not own the group
  // can report it there too
  const headerActions = (
    <>
      {isOwner ? null : (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("report.group")}
          onPress={handleReportPress}
        >
          <Icon
            name="flag"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.red })}
          />
        </UIIconButton>
      )}
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("chat.leaveGroup")}
        loading={isLeaving}
        onPress={handleLeavePress}
      >
        <Icon
          name="log-out"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.red })}
        />
      </UIIconButton>
    </>
  );

  const avatarUrl = pendingUri ?? conversation?.avatarUrl;
  const isPhotoBusy = isPhotoPending || isRemovingPhoto;
  const handleRemovePhoto = async () => {
    try {
      await removePhoto();
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };
  const handlePhotoMenuAction = ({ nativeEvent }: NativeActionEvent) =>
    nativeEvent.event === "remove" ? handleRemovePhoto() : pickPhoto();
  const photo = (
    <View style={styles.photo}>
      <UIAvatar size="xxl" imageSrc={avatarUrl} />
    </View>
  );
  const photoButton = (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={t("app.changePhoto")}
      accessibilityState={{ busy: isPhotoBusy }}
      disabled={isPhotoBusy}
      onPress={pickPhoto}
    >
      {photo}
      {/* the camera says the photo changes, as on your own profile; it spins while one uploads */}
      <UIGlass radius={16} style={styles.photoBadge}>
        {isPhotoBusy ? <UISpinner /> : <Icon name="camera" size={17} />}
      </UIGlass>
    </UIPressable>
  );

  // the photo and fields scroll with the members, so a long description never pins the page
  const top = (
    <View style={styles.top}>
      {/* the owner changes the photo, or with one removes it from a menu; the others only see it */}
      {isOwner && conversation?.avatarUrl && !isPhotoBusy ? (
        <MenuView
          actions={[
            { id: "change", title: t("app.changePhoto") },
            {
              id: "remove",
              title: t("students.removePhoto"),
              attributes: { destructive: true },
            },
          ]}
          onPressAction={handlePhotoMenuAction}
          style={styles.photoMenu}
        >
          {/* the menu takes the tap; the button only draws it */}
          <View pointerEvents="none">{photoButton}</View>
        </MenuView>
      ) : isOwner ? (
        <View style={styles.photoMenu}>{photoButton}</View>
      ) : (
        <View style={styles.photoMenu}>{photo}</View>
      )}
      {isOwner ? (
        <Controller
          control={control}
          name="groupName"
          render={({ field, fieldState }) => (
            <UIInput
              captionText={t("app.groupName")}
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
      ) : null}
      {isOwner ? (
        <Controller
          control={control}
          name="description"
          render={({ field, fieldState }) => (
            <UIInput
              // iOS keeps a multiline field's height when its text is set from code (the saved description
              // comes back): a new field fits it
              key={conversation?.description ?? ""}
              captionText={t("chat.groupDescription")}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              errorText={
                fieldState.error?.message && t(fieldState.error.message)
              }
              multiline
              maxChars={500}
            />
          )}
        />
      ) : conversation?.description ? (
        <UIText color="soft">{conversation.description}</UIText>
      ) : null}
      {membersHeading}
    </View>
  );

  return (
    <UIPage>
      <UICollapsingHeader
        title={conversation?.name ?? ""}
        isCompact={isHeaderCompact}
        onBackPress={handleBackPress}
        backLabel={t("app.back")}
        onLayout={handleHeaderLayout}
        actions={headerActions}
      />
      <FlashList
        // the focused field scrolls clear of the keyboard and of Save riding on it
        renderScrollComponent={KeyboardAwareScrollView}
        // FlashList forwards these to its scroll component; a typed prop for it doesn't exist
        overrideProps={{ bottomOffset: vs(GROUP_SAVE_BAR_HEIGHT) }}
        ListHeaderComponent={top}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        data={members}
        onEndReached={handleEndReached}
        keyExtractor={(member) => member.student.id ?? member.joinedAt}
        showsVerticalScrollIndicator={false}
        // a tap beside the fields closes the keyboard; scrolling keeps it, to read what was typed
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list(headerHeight, isDirty)}
        ListEmptyComponent={
          isPending ? (
            <UISkeletonRow count={4} />
          ) : isError ? (
            <UIQueryError message={t("apiState.error")} onRetry={refetch} />
          ) : null
        }
        renderItem={({ item: member }) => (
          <GroupMember
            member={member}
            canRemove={isOwner && member.student.id !== profile?.id}
            onRemove={handleRemovePress}
            isRemoving={member.student.id === removingUserId}
          />
        )}
      />
      {/* a changed name brings Save, riding above the keyboard; UIPage's home-indicator gap is dropped
          while the keyboard is open */}
      {isDirty ? (
        <KeyboardStickyView
          offset={{ opened: bottomInset }}
          style={styles.footer}
        >
          <UIButton
            radius="sm"
            accessibilityRole="button"
            disabled={!isValid}
            loading={isSaving}
            onPress={handleSavePress}
          >
            <UIText weight="semibold" color="black">
              {t("chat.saveGroup")}
            </UIText>
          </UIButton>
        </KeyboardStickyView>
      ) : null}
      <ReportSheet ref={reportRef} targetId={id} targetType="group" />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  // UIPage already pads the status bar; the rest of the header height is added here
  top: {
    gap: theme.vs(24),
    paddingBottom: theme.vs(12),
  },
  // while Save shows over the list's bottom, the last member scrolls clear of it
  list: (headerHeight: number, isSaveShown: boolean) => ({
    paddingTop: Math.max(headerHeight - rt.insets.top, 0) + theme.vs(8),
    paddingHorizontal: theme.s(16),
    paddingBottom: theme.vs(16 + (isSaveShown ? GROUP_SAVE_BAR_HEIGHT : 0)),
  }),
  membersHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
  },
  grow: { flex: 1 },
  photoMenu: { alignSelf: "center" },
  photoBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: theme.vs(32),
    height: theme.vs(32),
    alignItems: "center",
    justifyContent: "center",
  },
  photo: {
    borderRadius: theme.vs(999),
    overflow: "hidden",
  },
  footer: {
    paddingHorizontal: theme.s(16),
    paddingTop: theme.vs(8),
    paddingBottom: theme.vs(12),
  },
}));
