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
import { UISwitch, UIText, UIAlert } from "@/ui";
import { PUSH_CATEGORIES, apiErrorKey } from "@/utils";

// which pushes reach the student: every one, then one switch per category, off while every one is off.
// News by email is apart from them: it needs no permission of the phone. Each switch saves at once, as a toggle does; no Save button. A page of the settings sheet
export const NotificationSettingsPage = () => {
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

  const handleEmailNewsChange = async (emailNews: boolean) => {
    try {
      await updatePushSettings({ body: { emailNews } });
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };

  return (
    <View>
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
      <View style={styles.row(true)}>
        <UIText weight="medium" style={styles.label}>
          {t("app.emailNews")}
        </UIText>
        <UISwitch
          accessibilityLabel={t("app.emailNews")}
          disabled={!pushSettings}
          value={Boolean(pushSettings?.emailNews)}
          onValueChange={handleEmailNewsChange}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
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
