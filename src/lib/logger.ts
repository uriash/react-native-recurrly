import { posthog } from "./posthog";

/**
 * Dedicated logger whose records are exported to PostHog Logs. This controls explicit log
 * records only: console.log/info/warn are not exported as logs. console.error IS sent to
 * PostHog separately, as an exception, via errorTracking.autocapture in posthog.ts, so keep
 * secrets and user data out of console.error too. No-op when PostHog is not configured.
 * Never pass secrets, request bodies or user data as attributes.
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
