import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { useFonts } from "expo-font";
import { SplashScreen, Stack, useGlobalSearchParams, usePathname } from "expo-router";
import { PostHogProvider } from "posthog-react-native";
import { useEffect, useRef } from "react";
import "../global.css";
import { posthog } from "../lib/posthog";

SplashScreen.preventAutoHideAsync();

export const unstable_settings = { initialRouteName: "(tabs)" };

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
if (!publishableKey) {
  throw new Error("Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add it to your .env file.");
}

function RootNavigator() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { user } = useUser();
  const identifiedUserId = useRef<string | null>(null);
  const pathname = usePathname();
  const params = useGlobalSearchParams();

  // expo-router has no autocapture for screens, so record each navigation manually.
  useEffect(() => {
    if (!posthog) return;
    posthog.screen(pathname, params as Record<string, string | string[]>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Identify once when Clerk reports a signed-in user (login, signup, or restored
  // session); reset when they sign out so the next user starts clean.
  useEffect(() => {
    if (!isLoaded || !posthog) return;
    if (isSignedIn && userId) {
      if (!user || identifiedUserId.current === userId) return;
      identifiedUserId.current = userId;
      posthog.identify(userId, {
        email: user?.primaryEmailAddress?.emailAddress ?? null,
        name: user?.fullName ?? null,
      });
    } else if (!isSignedIn) {
      // The ref is empty after a cold start, but PostHog may still hold an identity persisted by an
      // earlier launch (e.g. the session expired while the app was closed). Identified means the
      // distinct ID differs from the anonymous ID; both read '' until storage loads, hence ready().
      identifiedUserId.current = null;
      const client = posthog;
      let cancelled = false;
      client.ready().then(() => {
        // Skip if the user signed in meanwhile, or we'd wipe the fresh identify.
        if (!cancelled && client.getDistinctId() !== client.getAnonymousId()) client.reset();
      });
      return () => {
        cancelled = true;
      };
    }
  }, [isLoaded, isSignedIn, userId, user]);

  const [fontsLoaded] = useFonts({
    "sans-regular": require("../../assets/fonts/PlusJakartaSans-Regular.ttf"),
    "sans-bold": require("../../assets/fonts/PlusJakartaSans-Bold.ttf"),
    "sans-medium": require("../../assets/fonts/PlusJakartaSans-Medium.ttf"),
    "sans-semibold": require("../../assets/fonts/PlusJakartaSans-SemiBold.ttf"),
    "sans-extrabold": require("../../assets/fonts/PlusJakartaSans-ExtraBold.ttf"),
    "sans-light": require("../../assets/fonts/PlusJakartaSans-Light.ttf")
  });

  const ready = fontsLoaded && isLoaded;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!isSignedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="subscriptions/[id]" />
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const appTree = <RootNavigator />;

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      {posthog ? (
        <PostHogProvider client={posthog} autocapture={{ captureScreens: false, captureTouches: true }}>
          {appTree}
        </PostHogProvider>
      ) : (
        appTree
      )}
    </ClerkProvider>
  );
}
