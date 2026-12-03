import { useTranslation } from "react-i18next";
import { type AlertButton, Modal, Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { closeAlert, showAlert, useAlertStore } from "@/store/alertStore";
import { orderAlertButtons } from "@/utils/alert";
import { UIButton } from "./UIButton";
import { UIText } from "./UIText";

// Android's alert (UIAlert.show), drawn like iOS's: a rounded card, the text and pill buttons. Mounted once
// at the root
export const UIAlert = () => {
  const { t } = useTranslation();
  const request = useAlertStore((state) => state.request);
  const buttons = orderAlertButtons(
    request?.buttons?.length ? request.buttons : [{ text: t("app.ok") }],
  );
  const layout = buttons.length === 2 ? "row" : "column";
  styles.useVariants({ layout });
  // the back button and a tap outside close it only when the caller allows, as Android's alert does
  const handleRequestClose = () => {
    if (!request?.options?.cancelable) return;
    closeAlert();
    request.options.onDismiss?.();
  };
  // closes the alert first, so the button's action can open another
  const handleButtonPress = (button: AlertButton) => () => {
    closeAlert();
    button.onPress?.();
  };

  return (
    <Modal
      visible={Boolean(request)}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View style={styles.screen}>
        <Pressable
          accessible={false}
          onPress={handleRequestClose}
          style={styles.backdrop}
        />
        {request ? (
          <View accessibilityRole="alert" style={styles.card}>
            <View style={styles.text}>
              <UIText size="rg" weight="semibold">
                {request.title}
              </UIText>
              {request.message ? (
                <UIText size="body" color="secondary">
                  {request.message}
                </UIText>
              ) : null}
            </View>
            <View style={styles.buttons}>
              {buttons.map((button) => (
                <UIButton
                  key={button.text}
                  type={button.isPreferred ? "brand" : "secondary"}
                  onPress={handleButtonPress(button)}
                  style={styles.button}
                >
                  <UIText
                    weight="semibold"
                    color={button.style === "destructive" ? "error" : "white"}
                    numberOfLines={1}
                  >
                    {button.text}
                  </UIText>
                </UIButton>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

// UIAlert.show(title, message, buttons, options): Alert.alert's call, as Toast.show is react-native-toast-message's
UIAlert.show = showAlert;

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.s(36),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.ink50,
  },
  card: {
    width: "100%",
    maxWidth: theme.s(320),
    gap: theme.vs(18),
    padding: theme.s(20),
    borderRadius: theme.vs(32),
    borderWidth: 1,
    borderColor: theme.colors.white10,
    backgroundColor: theme.colors.surface,
  },
  text: { gap: theme.vs(6) },
  // two buttons share the row
  button: {
    variants: {
      layout: {
        row: { flex: 1, width: "auto" },
        column: {},
      },
    },
  },
  buttons: {
    gap: theme.s(8),
    variants: {
      layout: {
        row: { flexDirection: "row" },
        column: { flexDirection: "column" },
      },
    },
  },
}));
