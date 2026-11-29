import { useTranslation } from "react-i18next";
import { Linking, Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { ApiChatLocation } from "@/@types";
import { Icon, UIButton, UIText } from "@/ui";
import { isLiveChatLocation } from "@/utils";

type LocationCardProps = {
  location: ApiChatLocation;
};

// a place or a live location in a chat: its label, whether it is still moving and until when, and a
// button that opens it in the phone's maps app. No map is drawn: the app has no map library
export const LocationCard = ({ location }: LocationCardProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const isLive = isLiveChatLocation(location);
  const label =
    location.label ?? t(location.live ? "chat.liveLocation" : "chat.location");
  const status = location.live
    ? isLive
      ? t("chat.liveUntil", {
          time: new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(
            Date.parse(location.live.until),
          ),
        })
      : t("chat.liveEnded")
    : null;

  // Apple Maps on iOS; a geo: link on Android opens whichever maps app the student uses
  const handleOpenPress = async () => {
    const { lat, lng } = location;
    const query = encodeURIComponent(label);
    const url =
      Platform.OS === "ios"
        ? `https://maps.apple.com/?ll=${lat},${lng}&q=${query}`
        : `geo:${lat},${lng}?q=${lat},${lng}(${query})`;
    try {
      await Linking.openURL(url);
    } catch {
      toast.error(t("apiState.error"));
    }
  };

  return (
    <View style={styles.location}>
      <View style={styles.line}>
        <Icon name="map-pin" size={16} />
        <UIText weight="semibold" style={styles.grow}>
          {label}
        </UIText>
      </View>
      {status ? (
        <UIText size="sm" color="soft">
          {status}
        </UIText>
      ) : null}
      <UIButton type="secondary" onPress={handleOpenPress}>
        <UIText weight="semibold">{t("chat.openInMaps")}</UIText>
      </UIButton>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  location: {
    width: theme.s(232),
    gap: theme.vs(8),
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(6),
  },
  grow: {
    flex: 1,
  },
}));
