import type { AlertButton } from "react-native";

// UIAlert's buttons in iOS's order: two side by side with Cancel first, more stacked with Cancel last
export const orderAlertButtons = (buttons: AlertButton[]) => {
  const cancel = buttons.filter(({ style }) => style === "cancel");
  const actions = buttons.filter(({ style }) => style !== "cancel");
  return buttons.length === 2
    ? [...cancel, ...actions]
    : [...actions, ...cancel];
};
