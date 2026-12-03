import type { AlertButton, AlertOptions } from "react-native";

// an alert waiting to show on Android, where UIAlert draws it; iOS shows the system one
export type UIAlertRequest = {
  title: string;
  message?: string;
  buttons?: AlertButton[];
  options?: AlertOptions;
};
