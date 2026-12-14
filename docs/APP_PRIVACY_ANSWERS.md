# Lorefy App Privacy Answers

Read-only comparison on 2026-12-14 against [Lorefy in App Store Connect](https://appstoreconnect.apple.com/apps/6799704077/distribution/privacy). The published label lists 13 data types and no tracking. Recheck whenever an SDK or backend field changes.

## Build 40 review

The app manifest declares seven linked types including Product Interaction and Purchase History. The store label combines app and SDK uses. It also marks Advertising Data and Performance Data as linked. Verify those two flags and the advertising purposes against the signed build's SDK privacy report and the reward verification flow before certifying the label. The comparison did not change the published answers.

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

### Purchases

- Purchase History is linked for App Functionality. Verified purchase and restoration records determine ownership.

## Published answers covering Google Mobile Ads

Source: Google's AdMob guide to Apple's App Store data disclosure. Recheck when the SDK or its settings change.

- Location: Coarse Location (derived from the IP address). Purposes: Third-Party Advertising, Analytics.
- Identifiers: Device ID (the identifier for vendor; no IDFA without the ATT prompt). Purposes: Third-Party Advertising, Analytics.
- Advertising Data is marked linked for Third-Party Advertising and Analytics. Product Interaction also includes Third-Party Advertising alongside App Functionality and Analytics.
- Performance Data is marked linked. Crash Data and Other Diagnostic Data are unlinked. All three list Third-Party Advertising and Analytics.

## Data not collected by Lorefy

- Precise location. Coarse location only through the ads SDK above.
- Contacts, health, fitness, financial, payment, or sensitive information.
- Browsing history outside Lorefy.
- Advertising data, except what the ads SDK above collects.
- Crash or diagnostic data sent to Lorefy's own services. Diagnostics remain on-device unless the user exports them for support; the ads SDK sends its own diagnostics to Google.

## Retention and deletion

- Account data remains until the user deletes the account or requests deletion.
- Account deletion removes Supabase Auth, profile, synchronized state, community content covered by cascades, and private media.
- When an Apple refresh token is stored, deletion attempts to revoke it first. Confirm the token exchange and revocation on a disposable account in the release region before claiming end-to-end coverage.

## Public links

- Privacy Policy: https://lorefy-help.m-a-f-sh10.chatgpt.site/privacy
- Support: https://lorefy-help.m-a-f-sh10.chatgpt.site/support

