import { Alert, Platform } from "react-native";
import { create } from "zustand";
import type { UIAlertRequest } from "@/@types";

// the alert UIAlert shows on Android, or none
export const useAlertStore = create<{ request: UIAlertRequest | null }>(() => ({
  request: null,
}));

// Alert.alert's signature: iOS keeps the system alert, Android gets UIAlert's, drawn like iOS's
export const showAlert: typeof Alert.alert = (
  title,
  message,
  buttons,
  options,
) =>
  Platform.OS === "ios"
    ? Alert.alert(title, message, buttons, options)
    : useAlertStore.setState({ request: { title, message, buttons, options } });

export const closeAlert = () => useAlertStore.setState({ request: null });
