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
