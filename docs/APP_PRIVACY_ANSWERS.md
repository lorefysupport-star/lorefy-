# Lorefy App Privacy Answers

Use these answers in App Store Connect for the current beta build. Entered and published in App Store Connect on 2026-12-04 (12 data types, no tracking). Recheck them whenever an SDK or backend field changes.

## Tracking

- Data used to track users: No. Lorefy shows no App Tracking Transparency prompt, so the advertising identifier (IDFA) is never available to the ads SDK.
- Data linked across third-party apps or websites for advertising: No.
- Advertising SDKs: Google Mobile Ads (AdMob), rewarded ads only, opt-in from the Ink card (since 2026-12-04, build 38). European readers see Google's consent message first.

## Data linked to the user

### Contact Info

- Email Address: collected by Supabase Auth for account authentication and account recovery.
- Name: optional profile name supplied by the user.
- Purpose: App Functionality.

### User Content

- Photos or Videos: profile avatar/banner and optional review images.
- Other User Content: reviews, comments, recommendations, reports, profile biography, lists, progress, and preferences.
- Purpose: App Functionality and Content Moderation.

### Identifiers

- User ID: Supabase account UUID and public username. The UUID is also passed to Google as the rewarded-ad verification id so the server can credit Ink.
- Purpose: App Functionality.

### Usage Data

- Product Interaction: library state, favorites, reading progress, ratings, selected characters, and reading log are synchronized to the user's account.
- Purpose: App Functionality and Analytics shown to that user.

## Data collected by the Google Mobile Ads SDK (not linked to the user, not used for tracking)

Source: Google's AdMob guide to Apple's App Store data disclosure. Recheck when the SDK or its settings change.

- Location: Coarse Location (derived from the IP address). Purposes: Third-Party Advertising, Analytics.
- Identifiers: Device ID (the identifier for vendor; no IDFA without the ATT prompt). Purposes: Third-Party Advertising, Analytics.
- Usage Data: Advertising Data (not linked). Purposes: Third-Party Advertising, Analytics. Product Interaction stays in the linked section above, with Third-Party Advertising and Analytics added to its purposes (App Store Connect keeps one linked answer per data type).
- Diagnostics: Crash Data, Performance Data, Other Diagnostic Data. Purpose: Analytics.

## Data not collected by Lorefy

- Precise location. Coarse location only through the ads SDK above.
- Contacts, health, fitness, financial, payment, or sensitive information.
- Browsing history outside Lorefy.
- Advertising data, except what the ads SDK above collects.
- Crash or diagnostic data sent to Lorefy's own services. Diagnostics remain on-device unless the user exports them for support; the ads SDK sends its own diagnostics to Google.

## Retention and deletion

- Account data remains until the user deletes the account or requests deletion.
- Account deletion removes Supabase Auth, profile, synchronized state, community content covered by cascades, and private media.
- For Sign in with Apple, the Apple refresh token is revoked before account deletion, then removed from encrypted Supabase Vault storage.

## Public links

- Privacy Policy: https://lorefy-help.m-a-f-sh10.chatgpt.site/privacy
- Support: https://lorefy-help.m-a-f-sh10.chatgpt.site/support

