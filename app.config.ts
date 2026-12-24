import type { ConfigContext, ExpoConfig } from "expo/config";

// app.json plus the Google Maps key, which stays out of git: without it the map crashes the app on Android, so
// an Android build stops here instead
export default ({ config }: ConfigContext): ExpoConfig => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  if (process.env.EAS_BUILD_PLATFORM === "android" && !androidGoogleMapsApiKey)
    throw new Error(
      "GOOGLE_MAPS_ANDROID_API_KEY is missing: run the build through Doppler",
    );
  return {
    ...(config as ExpoConfig),
    plugins: config.plugins?.map((plugin) =>
      plugin === "react-native-better-maps"
        ? [plugin, { androidGoogleMapsApiKey }]
        : plugin,
    ),
  };
};
