import { posthog } from "./posthog";

/**
 * Dedicated logger whose records are exported to PostHog Logs. Only lines written through
 * this logger leave the device; the app's console output is not exported. No-op when
 * PostHog is not configured. Never pass secrets, request bodies or user data as attributes.
 *
 * To route all console output into PostHog as well, see the PostHog React Native logs docs.
 */
export const logger = {
  info: (body: string, attributes?: Record<string, string | number | boolean>) =>
    posthog?.logger.info(body, attributes),
  warn: (body: string, attributes?: Record<string, string | number | boolean>) =>
    posthog?.logger.warn(body, attributes),
  error: (body: string, attributes?: Record<string, string | number | boolean>) =>
    posthog?.logger.error(body, attributes),
};
