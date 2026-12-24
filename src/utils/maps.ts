import { Linking, Platform } from "react-native";

// opens a place in the phone's maps: Apple Maps on iOS; a geo: link on Android opens whichever maps app the
// student uses
export const openInMaps = (lat: number, lng: number, label: string) => {
  const query = encodeURIComponent(label);
  return Linking.openURL(
    Platform.OS === "ios"
      ? `https://maps.apple.com/?ll=${lat},${lng}&q=${query}`
      : `geo:${lat},${lng}?q=${lat},${lng}(${query})`,
  );
};

// opens Jedź Lublin with the place as the destination; without the app the link is a page with its store button.
// A development build uses the app's own scheme: a simulator opens no app from a site's link
export const openInJedzLublin = (lat: number, lng: number, name: string) =>
  Linking.openURL(
    `${__DEV__ ? "lublinbuswidget://" : "https://jedz.app/"}do?lat=${lat}&lng=${lng}&name=${encodeURIComponent(name)}`,
  );
