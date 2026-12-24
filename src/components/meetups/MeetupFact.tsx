import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIPressable, UIText } from "@/ui";
import { MeetupLongText } from "./MeetupLongText";

type MeetupFactProps = {
  icon: ComponentProps<typeof Icon>["name"];
  title: string;
  detail?: string;
  /** a title that may take many lines: the icon and the button stay beside its first one */
  isLong?: boolean;
  /** a status, faces or a button at the end of the row */
  trailing?: ReactNode;
  /** opens a page of the card; the row then ends with a chevron */
  onPress?: () => void;
};

// one line of a meetup's card: when, how many go, where
export const MeetupFact = ({
  icon,
  title,
  detail,
  isLong = false,
  trailing,
  onPress,
}: MeetupFactProps) => {
  styles.useVariants({ isLong, hasDetail: Boolean(detail) });
  const content = (
    <>
      <Icon
        name={icon}
        size={22}
        style={styles.icon}
        uniProps={(theme) => ({ color: theme.colors.lavender })}
      />
      <View style={styles.text}>
        {isLong ? (
          <MeetupLongText size="rg" weight="semibold" style={styles.long}>
            {title}
          </MeetupLongText>
        ) : (
          <UIText size="rg" weight="semibold" style={styles.title}>
            {title}
          </UIText>
        )}
        {detail ? (
          <UIText size="sm" color="secondary">
            {detail}
          </UIText>
        ) : null}
      </View>
      {trailing}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <UIPressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.row}
    >
      {content}
      <Icon
        name="chevron-right"
        size={18}
        style={styles.chevron}
        uniProps={(theme) => ({ color: theme.colors.white40 })}
      />
    </UIPressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(14),
    minHeight: theme.vs(44),
    paddingVertical: theme.vs(6),
    // with more than one line, all sits beside the first
    variants: {
      isLong: { true: { alignItems: "flex-start" } },
      hasDetail: { true: { alignItems: "flex-start" } },
    },
  },
  // a long title's first line is as tall as the small button beside it, so one line of text looks centered
  icon: {
    variants: {
      isLong: { true: { marginTop: theme.vs(4.5) } },
    },
  },
  // as tall as the icon, so they are level on both platforms
  title: { lineHeight: 22 },
  long: {
    lineHeight: theme.vs(21),
    paddingVertical: theme.vs(5),
  },
  text: {
    flex: 1,
    gap: theme.vs(2),
  },
  // the glyph has empty sides: close to what it follows, and its tip on the line of the other rows' ends
  chevron: {
    marginLeft: -theme.s(10),
    marginRight: -theme.s(6),
  },
}));
