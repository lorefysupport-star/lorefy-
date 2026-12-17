# App Privacy | Lorefy 1.0

**Tracking decision pending.** This is a review worksheet. Reconcile the exact archive and real network behavior with [Apple privacy definitions](https://developer.apple.com/app-store/app-privacy-details/), [SDK requirements](https://developer.apple.com/support/third-party-SDK-requirements/) and [Google disclosure guidance](https://developers.google.com/admob/ios/privacy/data-disclosure).

## Evidence from signed build 40 only

Running `python tools/apple-evidence.py ../Lorefy-App-Store/Evidence --ipa PATH_TO_IPA` found six privacy manifests with 13 distinct types. The CSV preserves each provider's linked, tracking and purpose flags. Repeat on the final archive. Never copy an earlier label as confirmation.

| Origin | Data to check | Purposes declared by the manifest |
| --- | --- | --- |
| Lorefy, linked | Name, Email Address, User ID, Photos or Videos, Other User Content, Purchase History | App functionality. Verify whether earned Ink and decoration history meet Apple's purchase definition. |
| Lorefy, linked | Product Interaction | App functionality and analytics |
| Google Mobile Ads, linked | Coarse Location, Advertising Data, Product Interaction, DeviceID | Third-party ads, developer advertising and analytics. DeviceID has a true tracking flag in this archive. |
| Google Mobile Ads, unlinked | Other Diagnostic Data, Performance Data, Crash Data | Analytics plus advertising for the first two |
| Google User Messaging Platform, unlinked | Coarse Location, Performance Data, Product Interaction | Functionality |

The SDK manifest is an investigation signal. Absence of an ATT prompt does not determine the answer. Build 41 source requests non-personalized rewarded ads after Google's consent check. This alone does not prove absence of tracking. Server-side reward verification supplies the account UUID to Google. Reconcile this use of linked User ID and the anti-fraud purpose with the actual SDK configuration. Verify the active ad unit, regional consent messages, privacy choices, age filters, ad information, reporting and close controls. Disable any tracking before authorization or implement and test ATT before any such data flow. Do not enable cross-app tracking using a substitute ID.

Check search queries and server retention, push tokens, device IDs, moderation reports, uploaded photos, private reading records, diagnostics and third-party processors. Include Search History if retained under Apple's definition. Review encryption, logs, retention, account removal including linked Apple authorization, and deletion of user-generated content. Reconcile the public policy and in-app policy after deployment.

## App Store Connect inspection, 15 December 2026

The [published label](https://appstoreconnect.apple.com/apps/6799704077/distribution/privacy) shows 13 categories and a policy URL on the old Singapore project. The endpoint served HTML markup as text/plain. Mumbai's configured privacy and support routes also returned text/plain. The public help site serves HTML but has older wording. Neither source changes nor the replacement site have been published.

| Compare against the release archive | Current label | Build 40 evidence to reconcile |
| --- | --- | --- |
| Device ID | Unlinked, analytics and third-party advertising | Ad SDK marks linked and tracking. Verify IDFA access, other identifiers, consent, linking, actual uses and ATT requirements. |
| Coarse location | Unlinked | Ads manifest links it. UMP does not. Confirm the union of active SDK uses. |
| Performance data | Linked | The two Google manifests declare unlinked. Check app-side attribution before changing this. |
| User ID | Linked, app functionality | Confirm the reward verification identifier's use and retention with the SDK provider. |
| Ad and interaction data | Third-party advertising among purposes | Reconcile developer advertising in the SDK against actual use. |
| Other categories | Compare with the detailed archive CSV | Check search retention, post and media handling and whether transactions exist in the selected version. |

Do not carry decisions from build 40 into the final questionnaire without review. Apple’s [privacy definitions](https://developer.apple.com/app-store/app-privacy-details/) refer to actual collection and use.
