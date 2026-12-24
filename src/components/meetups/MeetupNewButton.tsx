import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";
import { Icon, UIIconButton } from "@/ui";
import { MeetupMapBottom } from "./MeetupMapBottom";

type MeetupNewButtonProps = {
  onPress: () => void;
};

// the round plus in the map's bottom right corner, within the thumb's reach
export const MeetupNewButton = ({ onPress }: MeetupNewButtonProps) => {
  const { t } = useTranslation();

  return (
    <MeetupMapBottom>
      <UIIconButton
        size="xl"
        accessibilityRole="button"
        accessibilityLabel={t("meetups.new")}
        onPress={onPress}
        style={styles.button}
      >
        <Icon
          name="plus"
          size={26}
          uniProps={(theme) => ({ color: theme.colors.ink })}
        />
      </UIIconButton>
    </MeetupMapBottom>
  );
};

const styles = StyleSheet.create((theme) => ({
  button: {
    alignSelf: "flex-end",
    borderRadius: theme.vs(28),
    // white, not the purple of the pins, so it does not look like one more meetup
    backgroundColor: theme.colors.white,
  },
}));
