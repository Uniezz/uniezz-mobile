import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIIconButton } from "@/ui";
import { MeetupLongText } from "./MeetupLongText";

type MeetupCardHeaderProps = {
  title: string;
  /** a page inside the card: back to its first one */
  onBackPress?: () => void;
  /** icon buttons before the close one */
  actions?: ReactNode;
  onClosePress: () => void;
};

// the top row of a meetup's card and of the pages inside it
export const MeetupCardHeader = ({
  title,
  onBackPress,
  actions,
  onClosePress,
}: MeetupCardHeaderProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      {onBackPress ? (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={t("app.back")}
          onPress={onBackPress}
          style={styles.back}
        >
          <Icon name="chevron-left" size={24} />
        </UIIconButton>
      ) : null}
      <MeetupLongText
        size="lg"
        weight="semibold"
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </MeetupLongText>
      {actions}
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={t("app.close")}
        onPress={onClosePress}
        style={styles.close}
      >
        <Icon name="x" size={22} />
      </UIIconButton>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  // the buttons stay beside the first line of a long title
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  title: {
    flex: 1,
    lineHeight: theme.vs(27),
    paddingVertical: theme.vs(6.5),
  },
  // their empty edges pulled into the card's padding, so the icons line up with the text
  back: { marginLeft: -theme.vs(8) },
  close: { marginRight: -theme.vs(9) },
}));
