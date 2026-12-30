import { AuthLogo } from "./AuthLogo";
import { LanguagePicker } from "@/components/LanguagePicker";
import { UIPage, UIText, UITextReveal } from "@/ui";
import { ReactNode } from "react";
import { Keyboard, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

const headlineEntering = FadeInDown.duration(380).delay(70);

type AuthPageProps = {
  children?: ReactNode;
  topText: string;
  bottomText?: string;
  /** beside the headline, on its right, e.g. Skip */
  titleAction?: ReactNode;
  /** an amber heads-up under the headline, e.g. the way the student signed in last time */
  noticeText?: string;
  /** small caps line above the headline, e.g. onboarding's step */
  labelText?: string;
  /** a changed headline rises out of a blur, for a page whose steps change it (onboarding) */
  revealsTitle?: boolean;
  /** lift the content above the keyboard, for a page with its own input (e.g. the email code) */
  avoidsKeyboard?: boolean;
  /** a picture centred in the free space between the headline and the buttons, e.g. the drawn student ID */
  illustration?: ReactNode;
};

export const AuthPage = ({
  children,
  topText,
  bottomText,
  noticeText,
  titleAction,
  labelText,
  revealsTitle = false,
  // off unless asked: the keyboard controller's view avoids the keyboard by default, so a page without
  // inputs rose when USOS's login closed with its keyboard still open
  avoidsKeyboard = false,
  illustration,
}: AuthPageProps) => {
  const title = (
    <UIText weight="bold" size="xxl">
      {topText}
    </UIText>
  );
  return (
    <UIPage style={styles.page}>
      <View style={styles.topBar}>
        <AuthLogo />
        <LanguagePicker />
      </View>
      <KeyboardAvoidingView
        behavior="padding"
        enabled={avoidsKeyboard}
        style={styles.body}
      >
        <View style={styles.top} />
        {/* a tap on the headline closes the keyboard, as it sits outside any scroll view */}
        <Animated.View
          entering={headlineEntering}
          onTouchStart={Keyboard.dismiss}
          style={styles.head}
        >
          {labelText ? (
            <UIText size="xs" weight="semibold" style={styles.label}>
              {labelText}
            </UIText>
          ) : null}
          <View style={styles.titleRow}>
            {revealsTitle ? (
              <UITextReveal key={topText} style={styles.title}>
                {title}
              </UITextReveal>
            ) : (
              <View style={styles.title}>{title}</View>
            )}
            {titleAction}
          </View>
          {bottomText ? (
            <UIText color="soft" style={styles.sub}>
              {bottomText}
            </UIText>
          ) : null}
          {noticeText ? (
            <UIText size="sm" color="amber">
              {noticeText}
            </UIText>
          ) : null}
        </Animated.View>
        {/* a picture fills the middle, between the headline and the buttons */}
        {illustration ? (
          <View style={styles.illustration}>{illustration}</View>
        ) : null}
        {children}
      </KeyboardAvoidingView>
    </UIPage>
  );
};

const styles = StyleSheet.create((theme, rt) => ({
  page: {
    paddingTop: rt.insets.top + theme.vs(12),
  },
  body: {
    flex: 1,
    paddingHorizontal: theme.s(20),
  },
  topBar: {
    paddingHorizontal: theme.s(20),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  top: {
    height: theme.vs(24),
  },
  illustration: {
    flex: 1,
    justifyContent: "center",
    paddingBottom: theme.vs(20),
  },
  head: {
    gap: theme.vs(8),
    paddingHorizontal: theme.s(4),
    paddingBottom: theme.vs(20),
    // takes the free space below, so the buttons sit at the bottom; content that fills the page (flex: 1)
    // leaves it none
    marginBottom: "auto",
  },
  // the action sits on the headline's first line, also when it wraps
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: theme.s(12),
  },
  title: {
    flex: 1,
  },
  label: {
    color: theme.colors.lavender,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  sub: {
    lineHeight: theme.vs(15 * 1.45),
  },
}));
