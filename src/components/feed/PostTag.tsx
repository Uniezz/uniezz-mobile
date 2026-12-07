import { StyleSheet } from "react-native-unistyles";
import { UIPressable, Icon, UIText } from "@/ui";
import { formatTag } from "@/utils";

type PostTagProps = {
  tag: string;
  /** shows a ✕ and makes the chip remove the tag */
  onRemove?: () => void;
  removeLabel?: string;
};

// a post hashtag; a removable chip in the composer
export const PostTag = ({ tag, onRemove, removeLabel }: PostTagProps) => {
  const label = (
    <UIText size="sm" weight="semibold" color="link">
      {formatTag(tag)}
    </UIText>
  );

  // on a post: plain coloured text, as on Instagram
  if (!onRemove) return label;

  return (
    <UIPressable
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={removeLabel}
      onPress={onRemove}
      style={styles.tag}
    >
      {label}
      <Icon
        name="x"
        size={14}
        uniProps={(theme) => ({ color: theme.colors.lavender })}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the same lavender text on a soft pill, so it reads as one tag to remove
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(4),
    paddingVertical: theme.vs(5),
    paddingLeft: theme.s(10),
    paddingRight: theme.s(7),
    borderRadius: theme.vs(999),
    backgroundColor: theme.colors.lavender15,
  },
}));
