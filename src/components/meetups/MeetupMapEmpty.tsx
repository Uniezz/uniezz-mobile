import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { MeetupFilter } from "@/@types";
import { UIButton, UIText } from "@/ui";
import { MEETUP_EMPTY_TITLES } from "@/utils";
import { MeetupMapPanel } from "./MeetupMapPanel";

type MeetupMapEmptyProps = {
  filter: MeetupFilter;
  onNewPress: () => void;
  onShowAllPress: () => void;
};

// no meetups on the visible map: invites to make one, or to drop the filter that hides them
export const MeetupMapEmpty = ({
  filter,
  onNewPress,
  onShowAllPress,
}: MeetupMapEmptyProps) => {
  const { t } = useTranslation();
  const isFiltered = filter !== "all";

  return (
    <MeetupMapPanel>
      <UIText size="title3" weight="semibold" style={styles.centered}>
        {t(MEETUP_EMPTY_TITLES[filter])}
      </UIText>
      {isFiltered ? null : (
        <UIText color="secondary" style={styles.centered}>
          {t("meetups.emptyHint")}
        </UIText>
      )}
      <View style={styles.buttons}>
        {isFiltered ? (
          <UIButton
            type="secondary"
            accessibilityRole="button"
            onPress={onShowAllPress}
            style={styles.button}
          >
            <UIText weight="semibold" numberOfLines={1}>
              {t("meetups.showAll")}
            </UIText>
          </UIButton>
        ) : null}
        <UIButton
          accessibilityRole="button"
          onPress={onNewPress}
          style={styles.button}
        >
          <UIText weight="semibold" color="black" numberOfLines={1}>
            {t("meetups.new")}
          </UIText>
        </UIButton>
      </View>
    </MeetupMapPanel>
  );
};

const styles = StyleSheet.create((theme) => ({
  centered: { textAlign: "center" },
  buttons: { flexDirection: "row", gap: theme.s(8) },
  button: { flex: 1 },
}));
