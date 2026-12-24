import Constants from "expo-constants";
import PostHog from "posthog-react-native";
import { Platform } from "react-native";

// Read the project token optionally from app.config.js extras and never construct PostHog
// with a placeholder token when POSTHOG_PROJECT_TOKEN is unset.
const rawProjectToken = Constants.expoConfig?.extra?.posthogProjectToken as string | undefined;
const token = rawProjectToken?.trim() || undefined;
const rawHost = Constants.expoConfig?.extra?.posthogHost as string | undefined;
const host = rawHost?.trim() || "https://us.i.posthog.com";

if (!token && __DEV__) {
  console.error(
    "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured"
  );
}

/**
 * PostHog client instance. Null when POSTHOG_PROJECT_TOKEN is unset.
 * @see https://posthog.com/docs/libraries/react-native
 */
export const posthog: PostHog | null = token
  ? new PostHog(token, {
      host,
      // On web, expo-file-system has no document directory and AsyncStorage isn't installed, so the SDK
      // throws "No storage available". Use the browser's localStorage instead (guarded for static/SSR
      // rendering, where the SDK falls back to memory). Native keeps the SDK's default file storage.
      customStorage: Platform.OS === "web" && typeof window !== "undefined" ? window.localStorage : undefined,
      captureAppLifecycleEvents: true,
      // SDK-native log capture (OTLP handled by the SDK). Only posthog.logger / captureLog calls are exported.
      logs: {
        serviceName: "recurrly",
        environment: __DEV__ ? "development" : "production",
        serviceVersion: Constants.expoConfig?.version
      },
      // Global error handling: uncaught JS exceptions, unhandled promise rejections, and
      // console.error output (which also surfaces render errors caught by expo-router's boundary).
      errorTracking: {
        autocapture: {
          uncaughtExceptions: true,
          unhandledRejections: true,
          console: ["error"]
        }
      }
    })
  : null;

if (posthog && __DEV__) {
  posthog.debug(true);
}
