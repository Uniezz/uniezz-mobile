import { router, useNavigation } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useTranslation } from "react-i18next";
import { LayoutChangeEvent, View, Platform } from "react-native";
import { EaseView } from "react-native-ease";
import { StyleSheet } from "react-native-unistyles";
import {
  UIPressable,
  Icon,
  UIIconButton,
  UISpinner,
  UIText,
  UIBlur,
  UIAlert,
} from "@/ui";
import { HEADER_TRANSITION } from "@/utils";

type ComposerHeaderProps = {
  title: string;
  actionLabel: string;
  disabled: boolean;
  /** a spinner over the action's label while it publishes or saves */
  loading?: boolean;
  onAction: () => void;
  /** form scrolled: blurred backdrop behind the header */
  isScrolled: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
  /** unsaved input: leaving, by X, swipe or Back, asks first */
  isDirty: boolean;
};

// pinned over the form, with the same blurred backdrop as the profile header

export const ComposerHeader = ({
  title,
  actionLabel,
  disabled,
  loading = false,
  onAction,
  isScrolled,
  onLayout,
  isDirty,
}: ComposerHeaderProps) => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  usePreventRemove(isDirty, ({ data }) =>
    UIAlert.show(
      t("app.unsavedChangesTitle"),
      t("app.discardChangesDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("app.discardChanges"),
          style: "destructive",
          onPress: () => navigation.dispatch(data.action),
        },
      ],
    ),
  );
  return (
    <View style={styles.header} onLayout={onLayout}>
      <EaseView
        animate={{ opacity: isScrolled ? 1 : 0 }}
        transition={HEADER_TRANSITION}
        style={styles.backdrop}
      >
        <UIBlur intensity={50} tint="dark" style={styles.blur} />
      </EaseView>
      <View style={styles.row}>
        <UIIconButton
          size="lg"
          accessibilityRole="button"
          accessibilityLabel={t("app.close")}
          onPress={() => router.back()}
        >
          <Icon
            name="x"
            size={20}
            uniProps={(theme) => ({ color: theme.colors.white80 })}
          />
        </UIIconButton>
        <UIText size="md" weight="semibold" style={styles.title}>
          {title}
        </UIText>
        <UIPressable
          accessibilityRole="button"
          accessibilityState={{ disabled, busy: loading }}
          disabled={disabled}
          onPress={onAction}
          style={styles.action(disabled && !loading)}
        >
          {/* the label stays laid out under the spinner, so the button keeps its width */}
          <UIText weight="semibold" color="black" style={styles.label(loading)}>
            {actionLabel}
          </UIText>
          {loading ? (
            <View style={styles.spinner}>
              <UISpinner tone="dark" />
            </View>
          ) : null}
        </UIPressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    pointerEvents: "box-none",
    paddingTop: rt.insets.top + theme.vs(8),
    paddingHorizontal: theme.s(20),
    paddingBottom: theme.vs(12),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.white5,
  },
  blur: {
    flex: 1,
    // Android has no real blur: an opaque fill, so nothing scrolls through
    backgroundColor:
      Platform.OS === "android" ? theme.colors.ink : theme.colors.ink40,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(10),
    height: theme.vs(44),
  },
  title: {
    flex: 1,
  },
  action: (disabled: boolean) => ({
    height: theme.vs(44),
    paddingHorizontal: theme.s(16),
    borderRadius: theme.vs(12),
    borderWidth: 1,
    borderColor: theme.colors.white20,
    justifyContent: "center",
    backgroundColor: disabled ? theme.colors.white40 : theme.colors.white,
  }),
  label: (hidden: boolean) => ({ opacity: hidden ? 0 : 1 }),
  spinner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
}));
