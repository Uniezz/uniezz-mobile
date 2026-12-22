import { useTranslation } from "react-i18next";
import type { LayoutChangeEvent } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useInviteShare } from "@/hooks";
import { Icon, UIPressable, UIQueryError, UISkeleton, UIText } from "@/ui";

type InviteCardProps = {
  /** where the card ends, so the screen pins a one-line copy once it scrolls away */
  onLayout: (event: LayoutChangeEvent) => void;
};

// the whole card shares the link, amber, the coins' colour, as the call to earn them; the icon copies just the code
export const InviteCard = ({ onLayout }: InviteCardProps) => {
  const { t } = useTranslation();
  const { invite, isPending, isError, refetch, share, copy } = useInviteShare();

  if (isPending) return <UISkeleton height={116} />;
  if (isError)
    return <UIQueryError message={t("apiState.error")} onRetry={refetch} />;
  if (!invite) return null;
  return (
    <UIPressable
      style={styles.invite}
      accessibilityRole="button"
      accessibilityLabel={t("rewards.inviteFriends")}
      onPress={share}
      onLayout={onLayout}
    >
      <UIText weight="semibold" color="black" style={styles.grow}>
        {invite.code}
      </UIText>
      <UIPressable
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={`${t("chat.copy")}: ${invite.code}`}
        onPress={copy}
      >
        <Icon
          name="copy"
          size={20}
          uniProps={(theme) => ({ color: theme.colors.ink })}
        />
      </UIPressable>
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  invite: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    padding: theme.s(16),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.amber,
  },
  grow: { flex: 1 },
}));
