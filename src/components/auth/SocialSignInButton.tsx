import { StyleSheet } from "react-native-unistyles";
import { UIButton, UIText } from "@/ui";
import { APPLE_ICON, GOOGLE_ICON } from "@/utils";
import { DrawnIcon } from "./DrawnIcon";

type SocialSignInButtonProps = {
  provider: "apple" | "google";
  label: string;
  onPress: () => void;
  /** when its logo starts tracing itself, so the welcome screen's logos draw in turn */
  delayMs?: number;
  loading?: boolean;
  disabled?: boolean;
};

// Apple's or Google's logo and wording on a white-outlined dark button, as Apple's guidelines allow; one look
// for both, the same size and weight, as App Review asks
export const SocialSignInButton = ({
  provider,
  label,
  onPress,
  delayMs,
  loading,
  disabled,
}: SocialSignInButtonProps) => (
  <UIButton
    type="secondary"
    size="rg"
    radius="sm"
    onPress={onPress}
    loading={loading}
    disabled={disabled}
    style={styles.button}
  >
    {provider === "apple" ? (
      <DrawnIcon
        icon={APPLE_ICON}
        delayMs={delayMs}
        uniProps={(theme) => ({ color: theme.colors.white })}
      />
    ) : (
      <DrawnIcon icon={GOOGLE_ICON} delayMs={delayMs} />
    )}
    <UIText weight="semibold" size="md">
      {label}
    </UIText>
  </UIButton>
);

const styles = StyleSheet.create((theme) => ({
  // see-through with a brighter outline than the secondary button's, as in the chosen mock-up
  button: {
    flexDirection: "row",
    gap: theme.s(10),
    backgroundColor: "transparent",
    borderColor: theme.colors.white20,
  },
}));
