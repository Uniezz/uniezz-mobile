import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { UIAvatar, UIPressable, UIText } from "@/ui";

type MatchToastProps = {
  name: string;
  avatarUrl?: string | null;
  title: string;
  actionLabel: string;
  onPress: () => void;
};

// a match, in the same card as every other toast: avatar and name, the chat action on the right
export const MatchToast = ({
  name,
  avatarUrl,
  title,
  actionLabel,
  onPress,
}: MatchToastProps) => (
  <UIPressable
    accessibilityRole="button"
    accessibilityLabel={`${title}, ${name}`}
    onPress={onPress}
    style={styles.toast}
  >
    <UIAvatar size="sm" imageSrc={avatarUrl} />
    <View style={styles.text}>
      <UIText weight="semibold" color="success" numberOfLines={1}>
        {title}
      </UIText>
      <UIText size="sm" color="secondary" numberOfLines={1}>
        {name}
      </UIText>
    </View>
    <View style={styles.action}>
      <UIText size="sm" weight="semibold" color="black">
        {actionLabel}
      </UIText>
    </View>
  </UIPressable>
);

const styles = StyleSheet.create((theme) => ({
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(12),
    marginHorizontal: theme.s(16),
    padding: theme.s(16),
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.white10,
    borderWidth: 1,
    borderRadius: theme.vs(16),
  },
  text: {
    flex: 1,
    gap: theme.vs(2),
  },
  action: {
    paddingHorizontal: theme.s(14),
    paddingVertical: theme.vs(8),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.white,
  },
}));
