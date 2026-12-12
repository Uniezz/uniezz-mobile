import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import { useSession } from "@/contexts";
import { useMyProfile } from "@/hooks";
import { showGuestSheet, showVerifySheet } from "@/store";
import { Icon, UIPressable } from "@/ui";
import { VERIFIED_TICK_SIZES } from "@/utils";

type VerifiedTickProps = {
  size?: keyof typeof VERIFIED_TICK_SIZES;
};

// the tick beside a verified student's name. Unverified students are hidden from others, so every other
// student has it; a tap asks a guest to sign in and an unverified student to verify, and tells the rest
export const VerifiedTick = ({ size = "sm" }: VerifiedTickProps) => {
  const { t } = useTranslation();
  const { isGuest } = useSession();
  const { data: profile } = useMyProfile();

  const handlePress = () => {
    if (isGuest) return showGuestSheet("guest.reasonTick");
    if (profile?.verified === false)
      return showVerifySheet("verify.tickReason");
    toast(t("verify.verified"));
  };

  return (
    <UIPressable
      accessibilityRole="button"
      accessibilityLabel={t("verify.verified")}
      hitSlop={8}
      onPress={handlePress}
      style={styles.tick}
    >
      <Icon
        name="badge-check"
        size={VERIFIED_TICK_SIZES[size]}
        uniProps={(theme) => ({ color: theme.colors.lavender })}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create({
  tick: { flexShrink: 0 },
});
