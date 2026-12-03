import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import {
  useMyPushSettings,
  useNotificationPermission,
  useRequestNotificationPermission,
  useUpdateMyPushSettings,
} from "@/hooks";
import { UIBottomSheet, UISwitch, UIText, UIAlert } from "@/ui";
import { PUSH_CATEGORIES, apiErrorKey } from "@/utils";

type NotificationSettingsSheetProps = {
  ref: Ref<BottomSheetModal>;
};

// which pushes reach the student: every one, then one switch per category, off while every one is off.
// Each switch saves at once, as a toggle does; no Save button
export const NotificationSettingsSheet = ({
  ref,
}: NotificationSettingsSheetProps) => {
  const { t } = useTranslation();
  const { isEnabled: areNotificationsEnabled, canAsk: canAskNotifications } =
    useNotificationPermission();
  const { mutateAsync: requestNotifications } =
    useRequestNotificationPermission();
  const { data: pushSettings } = useMyPushSettings();
  const { mutateAsync: updatePushSettings } = useUpdateMyPushSettings();
  // on only when the system allows them and the account has not switched them off
  const arePushesOn =
    areNotificationsEnabled && pushSettings?.enabled !== false;

  const handleEnableNotifications = async () => {
    try {
      const { granted } = await requestNotifications();
      if (!granted) return;
      if (pushSettings?.enabled === false) {
        await updatePushSettings({ body: { enabled: true } });
      }
    } catch {
      toast.error(t("apiState.error"));
    }
  };
  // once the system allows them, the switch is the account's; before that the app can ask only once,
  // and after a refusal only the system settings can turn them on
  const handleAllChange = async () => {
    if (!areNotificationsEnabled) {
      if (!canAskNotifications) return Linking.openSettings();
      return UIAlert.show(
        t("app.notificationsPromptTitle"),
        t("app.notificationsPromptMessage"),
        [
          { text: t("app.notNow"), style: "cancel" },
          {
            text: t("app.notificationsEnable"),
            onPress: handleEnableNotifications,
          },
        ],
      );
    }
    try {
      await updatePushSettings({ body: { enabled: !arePushesOn } });
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };

  return (
    <UIBottomSheet ref={ref} title={t("topbar.notifications")}>
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.row(false)}>
          <UIText weight="medium" style={styles.label}>
            {t("app.pushAll")}
          </UIText>
          <UISwitch
            accessibilityLabel={t("app.pushAll")}
            value={arePushesOn}
            onValueChange={handleAllChange}
          />
        </View>
        {PUSH_CATEGORIES.map(([category, label]) => {
          const handleCategoryChange = async () => {
            try {
              await updatePushSettings({
                body: { [category]: !pushSettings?.[category] },
              });
            } catch (error) {
              toast.error(t(apiErrorKey(error)));
            }
          };
          return (
            <View key={category} style={styles.row(true)}>
              <UIText
                weight="medium"
                color={arePushesOn ? "white" : "gray"}
                style={styles.label}
              >
                {t(label)}
              </UIText>
              <UISwitch
                accessibilityLabel={t(label)}
                disabled={!arePushesOn}
                value={Boolean(pushSettings?.[category])}
                onValueChange={handleCategoryChange}
              />
            </View>
          );
        })}
      </BottomSheetScrollView>
    </UIBottomSheet>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    paddingHorizontal: theme.s(16),
    paddingBottom: rt.insets.bottom + theme.vs(16),
  },
  row: (divided: boolean) => ({
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    minHeight: theme.vs(52),
    borderTopWidth: divided ? 1 : 0,
    borderTopColor: theme.colors.white5,
  }),
  label: {
    flex: 1,
  },
}));
