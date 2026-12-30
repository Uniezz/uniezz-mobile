import "@/schemas";
import { env } from "@/schemas/env";
import "@/internationalization";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Toaster } from "sonner-native";
import { UIAlert, UIPhotoViewer } from "@/ui";
import { GuestSignInSheet } from "@/components/auth";
import { SplashOverlay } from "@/components/splash";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryProvider, SessionProvider, useSession } from "@/contexts";
import { Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { dismissAllNotificationsAsync } from "expo-notifications";
import { AppState, Image as NativeImage, LogBox, Platform } from "react-native";
import { Image } from "expo-image";
import { type ReactElement, useEffect, useState } from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { StyleSheet } from "react-native-unistyles";
import { PostHogProvider, useFeatureFlag } from "posthog-react-native";
import {
  useForegroundNotifications,
  useNotificationTaps,
  useScreenTracking,
} from "@/hooks";
import { countActiveDay, markGreetPromptShown, promptAppUpdate } from "@/store";
import { darkTheme } from "@/theme";
import {
  stackHostNativeProps,
  stackScreenOptions,
  screenIdParam,
  IGNORED_DEV_LOGS,
  PROFILE_CAT,
} from "@/utils";

// must run before the first render: iOS hides the splash as soon as any RN content appears,
// unless prevent was already called. The splash overlay hides it once its logo has drawn.
LogBox.ignoreLogs(IGNORED_DEV_LOGS);
SplashScreen.preventAutoHideAsync();

// the cat of a card without photos, decoded into memory now, so it shows with the card instead of a moment after
Image.prefetch(NativeImage.resolveAssetSource(PROFILE_CAT).uri, "memory");

// the window behind the navigator is white by default and shows through during push transitions
SystemUI.setBackgroundColorAsync(darkTheme.colors.ink);

// opening the app, cold or from the background, clears its pushes from the notification center.
// The badge is left alone: the server sets it, and the app from GET /chat/unread (useChatUnread)
dismissAllNotificationsAsync();
countActiveDay();
AppState.addEventListener("change", (state) => {
  if (state !== "active") return;
  dismissAllNotificationsAsync();
  countActiveDay();
});

function RootNavigator(): React.JSX.Element {
  const { session, isGuest, isLoading } = useSession();
  // on until the flag says no: the flags load just after a launch, and a chat opened by a push meanwhile was dropped
  const chatEnabled = useFeatureFlag("chat") !== false;
  const coinsEnabled = useFeatureFlag("coins") !== false;
  const segments = useSegments();
  // the overlay stays until its logo has drawn over the native splash: a signed-out start is ready sooner,
  // and removing it first left the native splash up, or a black frame once it hid
  const [isSplashLogoShown, setIsSplashLogoShown] = useState(false);
  const [isSplashLeft, setIsSplashLeft] = useState(false);
  useScreenTracking();
  useNotificationTaps(session?.token);
  useForegroundNotifications();

  // once per launch: a newer store build is offered with each platform's native update UI
  useEffect(() => {
    void promptAppUpdate();
  }, []);

  return (
    <>
      <Stack
        screenOptions={stackScreenOptions}
        unstable_nativeProps={stackHostNativeProps}
        screenLayout={ScreenSheetLayer}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="finish" />
        <Stack.Screen name="invite/[code]" options={{ animation: "fade" }} />
        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        </Stack.Protected>
        <Stack.Protected guard={!!session || isGuest}>
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen
            name="course/[id]"
            dangerouslySingular={screenIdParam}
          />
          <Stack.Screen
            name="professor/[id]"
            dangerouslySingular={screenIdParam}
          />
          <Stack.Screen name="dorm/[id]" dangerouslySingular={screenIdParam} />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
          <Stack.Protected guard={chatEnabled}>
            <Stack.Screen name="chat" />
            {/* counted as shown once it opens, however the student leaves it */}
            <Stack.Screen
              name="greet"
              options={{ animation: "fade" }}
              listeners={{ focus: markGreetPromptShown }}
            />
          </Stack.Protected>
          {/* one of each profile in the stack: profile → follows → your own row moves it up, not a copy */}
          <Stack.Screen name="profile" dangerouslySingular />
          <Stack.Screen name="verify" dangerouslySingular />
          <Stack.Screen name="feed" />
          <Stack.Screen name="post" />
          <Stack.Screen
            name="student/[id]"
            dangerouslySingular={screenIdParam}
          />
          <Stack.Screen name="students" dangerouslySingular />
          <Stack.Screen name="notifications" dangerouslySingular />
          <Stack.Screen name="follows" dangerouslySingular={screenIdParam} />
          <Stack.Protected guard={coinsEnabled}>
            <Stack.Screen name="rewards" dangerouslySingular />
          </Stack.Protected>
        </Stack.Protected>
      </Stack>
      {/* every cold start, a deep link's too: the first screen is chosen once the session and a route are known */}
      {isSplashLeft ? null : (
        <SplashOverlay
          isLeaving={isSplashLogoShown && !isLoading && segments.length > 0}
          onLogoShown={setIsSplashLogoShown}
          onLeft={setIsSplashLeft}
        />
      )}
    </>
  );
}

// each screen has its own sheet layer: a screen opened from a sheet covers the sheet, and Back returns to it
function ScreenSheetLayer({ children }: { children: ReactElement }) {
  return <BottomSheetModalProvider>{children}</BottomSheetModalProvider>;
}

export default function RootLayout() {
  return (
    <PostHogProvider
      autocapture={{
        captureTouches: true,
        captureScreens: false,
        propsToCapture: ["testID", "ph-label"],
      }}
      projectToken={env.EXPO_PUBLIC_PROJECT_TOKEN}
      options={{
        // the EU cloud keeps analytics in Frankfurt, as the privacy policy says
        host: "https://eu.i.posthog.com",
        // dev sends nothing; feature flags still load
        defaultOptIn: !__DEV__,
      }}
    >
      <KeyboardProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <QueryProvider>
            <SessionProvider>
              <BottomSheetModalProvider>
                <RootNavigator />
                {/* iOS shows the system alert, so only Android needs UIAlert */}
                {Platform.OS === "android" ? <UIAlert /> : null}
                <UIPhotoViewer />
                <GuestSignInSheet />
                <Toaster
                  theme="dark"
                  allowFontScaling={false}
                  styles={styles}
                />
              </BottomSheetModalProvider>
            </SessionProvider>
          </QueryProvider>
        </GestureHandlerRootView>
      </KeyboardProvider>
    </PostHogProvider>
  );
}

const styles = StyleSheet.create((theme) => ({
  toast: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.white10,
    borderWidth: 1,
    borderRadius: theme.vs(16),
  },
  title: { color: theme.colors.white },
  description: { color: theme.colors.white60 },
}));
