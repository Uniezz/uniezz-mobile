import { MenuView, type NativeActionEvent } from "@react-native-menu/menu";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Meetup } from "@/@types";
import { Icon, UIButton, UIText } from "@/ui";
import { openInJedzLublin, openInMaps } from "@/utils";

type MeetupMapButtonProps = {
  meetup: Meetup;
};

// how to get to a meetup. On iOS a tap asks where to open the place: Jedź Lublin, which plans the way there by bus,
// or the phone's maps. Jedź Lublin is not on Google Play yet, so Android opens the maps at once
export const MeetupMapButton = ({ meetup }: MeetupMapButtonProps) => {
  const { t } = useTranslation();
  const lat = meetup.exactLatitude ?? meetup.latitude;
  const lng = meetup.exactLongitude ?? meetup.longitude;
  const name = meetup.place ?? meetup.goal;

  const handleMapsPress = () => openInMaps(lat, lng, name);
  const handleAction = ({ nativeEvent }: NativeActionEvent) =>
    nativeEvent.event === "jedz"
      ? openInJedzLublin(lat, lng, name)
      : handleMapsPress();

  const button = (
    <UIButton
      type="secondary"
      accessibilityRole="button"
      onPress={handleMapsPress}
      style={styles.button}
    >
      <Icon name="map" size={18} />
      <UIText weight="semibold">{t("meetups.map")}</UIText>
    </UIButton>
  );
  if (Platform.OS !== "ios") return <View style={styles.map}>{button}</View>;
  return (
    <MenuView
      actions={[
        { id: "jedz", title: "Jedź Lublin", subtitle: t("meetups.byBus") },
        { id: "maps", title: t("chat.openInMaps") },
      ]}
      onPressAction={handleAction}
      style={styles.map}
    >
      {/* the menu takes the tap itself */}
      <View pointerEvents="none">{button}</View>
    </MenuView>
  );
};

const styles = StyleSheet.create((theme) => ({
  // a third of the main button beside it, or the whole row when there is none
  map: { flex: 1 },
  button: {
    flexDirection: "row",
    gap: theme.s(6),
  },
}));
