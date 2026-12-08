import { StyleSheet } from "react-native-unistyles";
import { Icon, UIBlur, UIText } from "@/ui";

type PostEventBadgeProps = {
  /** the event's date and time, formatted */
  date: string;
};

// an event's date on frosted glass over a post's photo, on the feed card and the post screen
export const PostEventBadge = ({ date }: PostEventBadgeProps) => (
  <UIBlur intensity={30} tint="dark" style={styles.badge}>
    <Icon
      name="calendar"
      size={13}
      uniProps={(theme) => ({ color: theme.colors.lavender })}
    />
    <UIText size="xs" weight="semibold">
      {date}
    </UIText>
  </UIBlur>
);

const styles = StyleSheet.create((theme) => ({
  // Android has no blur, so the fill carries it there
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(5),
    paddingVertical: theme.vs(5),
    paddingHorizontal: theme.s(10),
    borderRadius: theme.vs(999),
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.white20,
    backgroundColor: theme.colors.ink40,
  },
}));
