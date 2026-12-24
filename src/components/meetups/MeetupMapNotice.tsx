import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIPressable, UIText } from "@/ui";

type MeetupMapNoticeProps = {
  /** there is no connection, and the pins are from before */
  isOffline: boolean;
  onPress: () => void;
};

// under the filters when the meetups did not load; a tap tries again
export const MeetupMapNotice = ({
  isOffline,
  onPress,
}: MeetupMapNoticeProps) => {
  const { t } = useTranslation();

  return (
    <UIPressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.notice}
    >
      <Icon
        name="info"
        size={18}
        uniProps={(theme) => ({ color: theme.colors.amber })}
      />
      <UIText size="sm" weight="medium" style={styles.text}>
        {t(isOffline ? "meetups.offline" : "meetups.loadFailed")}
      </UIText>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    marginTop: theme.vs(10),
    marginHorizontal: theme.s(16),
    padding: theme.vs(12),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.ink90,
  },
  text: { flex: 1 },
}));
