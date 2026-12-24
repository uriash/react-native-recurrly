// Extends the static config in app.json. Exposes PostHog settings to the app via expo-constants.
module.exports = ({ config }) => ({
  ...config,
  plugins: [...(config.plugins ?? []), "expo-localization"],
  extra: {
    ...config.extra,
    posthogProjectToken: process.env.POSTHOG_PROJECT_TOKEN,
    posthogHost: process.env.POSTHOG_HOST || "https://us.i.posthog.com"
  }
});
