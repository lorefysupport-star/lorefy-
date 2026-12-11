# Lorefy UI, accessibility, and performance audit

2026-12-11 · `codex/ui-ux-pass` · baseline `888e195`

I reviewed the shared web source, Android shell, and the SQL used by reader search and the inbox. The rendered checks use local Chromium, demo data, blocked external requests, and controlled Home rail responses. Arabic RTL and English LTR were sampled at 320 and 390 CSS px. Theme checks included light, dark, all five color presets in both brightness modes, and two custom colors. The direction for this pass is to keep Lorefy's current layout, system type, zero letter spacing, and palette, and repair the existing controls. Chromium's accessibility tree and keyboard interactions provide the browser evidence. TalkBack and VoiceOver still need device checks.

## Accessibility and UX findings

| ID and severity | Finding and source | Evidence | Proposed fix and skill |
| --- | --- | --- | --- |
| A1 · High | Discovery actions lose their button role · `modules/lorefy-home-rails.js:63,104,135,154` | Chromium exposes new-release and trending actions as list items despite their localized names. Review previews also appear as list items. Someone navigating by buttons misses all three rails. | Keep the native button roles and remove the now-unneeded ARIA list wrappers. Keep the review excerpt and author as button text. **accessibility**, **web-accessibility**, **web-design-guidelines**. |
| A2 · Medium | “See more” loses keyboard focus · `modules/lorefy-home-rails.js:203,250` | Pressing Enter opens Community, hides the only focused element, and leaves focus on the body. Selecting a review preview already moves focus to its article. | Focus the newly selected Community tab after “See more” switches the view. Keep the review jump focused on the article. **web-accessibility**, **apple-design**. |
| A3 · Low | Legacy work picker carries an English screen-reader label · `uploads/files/lorefy-app.js:411`, `styles/lorefy-profile-sections.css:345` | The placeholder uses the document language while the accessible name is always “Search works.” The owning legacy section is hidden by the current stylesheet, which the browser confirmed on the profile route. | Check for an active entry point before editing this legacy picker. If restored, use the active language and the scope of the visible search hint. **accessibility**, **web-design-guidelines**, **frontend-design**. |
| A4 · Low | Small targets need route and platform evidence · `styles/lorefy-home-rails.css:22,45`, `styles/lorefy-chapter-detail.css:35` | The Home switch and “See more” declare 36 and 34 px minimums locally. The rendered shared rules yielded 44 px for both. The chapter range rule declares 36 px, with no independent measurement on a populated native chapter list. | Measure rendered chapter controls and Android targets before changing shared spacing. **ui-ux-pro-max**, **accessibility**, **apple-hig**. |
| A5 · Low | Theme changes can briefly obscure the selected tab · `styles/lorefy-home-rails.css:16,24,26` | The pill fill changes with the theme immediately and the selected text color transitions for 250 ms. A quick dark-to-light change at 320 px sampled `#0b0b0c` on `#19191b` before the text color settled. Inspect steady-state and keyboard ring contrast independently across presets. | Couple the selected foreground and fill through the theme change, keeping the existing indicator slide. **accessibility**, **ui-design**, **taste**, **ui-animation**. |
| A6 · Medium | Review score text falls below 4.5:1 in several themes · `styles/lorefy-home-rails.css:177–181` | For the three sampled score tiers, rendered text on the tinted chip measured 3.92–3.97:1 in Blue Light, 4.17–4.19:1 in Violet Light, 4.00–4.04:1 in Orange Light, 4.41:1 in Pink Light, and 4.16–4.23:1 in the sampled violet custom dark. Stable Home tab labels and focus indicators passed the sampled contrast checks. | Use existing `--ui-ink` for the number and keep the tier tint on the chip. **accessibility**, **web-design-guidelines**, **ui-design**, **taste**. |
| A7 · Low | Startup status is named in English under the initial Arabic document language · `index.html:2,145` | The static loading status has the accessible name “Loading Lorefy” before the application restores its language. Actual cold-launch announcement timing depends on the screen reader and WebView. | Verify cold-launch announcements with device assistive technology before changing early language initialization. **accessibility**, **web-accessibility**. |
| U1 · Medium | Failed Home requests silently remove the rails · `modules/lorefy-home-rails.js:156–190`, `modules/lorefy-api-catalog.js:1424–1427` | While pending, a sighted reader sees a skeleton and the accessibility tree has no loading status. On a provider rejection without cached results, the same empty array represents both failure and a successful zero-result list. The rail disappears for the one-hour request window and offers no retry. | Keep the cache fallback, announce pending/error state in Arabic and English, and let readers retry a failed rail independently. Keep successful empty rails quiet. **frontend-design**, **ui-ux-pro-max**, **web-accessibility**. |
| U2 · Low | Reduced-motion press feedback still scales cards · `styles/lorefy-home-rails.css:55–57,96–98,199–203` | The reduced-motion rules disable transitions, fade entrances, and stop the loading pulse. The active transforms still change card geometry on press, instantly. | Substitute a color-only or outline treatment after checking all themes. **ui-animation**, **animation-performance**, **review-animations**. |
| U3 · Medium | Community label clips at 320 px · `styles/lorefy-home-rails.css:12,22–28`, `styles/lorefy-home-cinema.css:7–12` | The switch allocates 58 px to each button, while the rendered English “Community” text measures 76.84 px before padding. The demo screenshot shows the label cut off when selected. The RTL Arabic label also extends just beyond its tab rectangle. | Tighten the gap between the narrow header controls and allow the longer English label to take more space. Keep the icons and tabs at 44 px or larger and verify both directions. **ui-design**, **taste**, **ui-ux-pro-max**. |

The sampled Home icon controls for profile, notifications, compose, and cover retry exposed names in both languages. Named buttons and selected tab state were visible in the tree, and the active tab showed a keyboard focus outline. Review excerpts use `dir="auto"`. Home quote titles are intentionally one line and the preview action opens the full review. These checks cover the sampled controls and do not establish app-wide coverage.

## Performance findings

| ID and severity | Finding and source | Evidence | Proposed fix and skill |
| --- | --- | --- | --- |
| P1 · Medium | Home screens continue showing stale rails with the same number of results · `modules/lorefy-home-rails.js:156–191` | In a controlled refresh, two new responses arrived with the same count but a changed title. The old title remained because the DOM key uses only count and language. Changes to taste or rank order can be invisible for the entire visit. | Key each rendered slot to the accepted response and language. Keep each other rail and the current focus stable during refresh. **systematic-debugging**, **vercel-react-best-practices**. |
| P2 · Low | Home enhancement scans review DOM repeatedly · `modules/lorefy-home-rails.js:127–130,196–215,274–282` | A document-wide observer schedules Home work, including while Community is selected. Building the review key walks all matching nodes before slicing to ten, and the score cleanup makes another pass. Rail paints already cap fresh cards at eight, trends at twelve, and previews at ten. | Measure large-feed update time and only inspect the needed nodes where the existing render contract permits. **performance**, **vercel-react-best-practices**, **ponytail-audit**. |
| P3 · Low | Startup runs parser-blocking scripts on the UI thread · `index.html:164–167,296–334` | The local browser loaded 358,402 decoded bytes for Lucide alone. Initial direct routes write the relevant catalog scripts synchronously, and direct work restoration parses one session record. Later catalog parts load on demand. This records transferred bytes and source order, with no measured device delay attribution. | Profile a cold direct-work route on Android before changing script order or parsing and preserve the deep-link catalog dependency. **performance**, **vercel-react-best-practices**. |
| P4 · Low | New-release cover is also a blurred backdrop · `modules/lorefy-home-rails.js:50–51,64–66`, `styles/lorefy-home-rails.css:65–81` | Two image elements use the same URL in each spotlight. Both already request lazy loading and async decoding. CSS reserves cover dimensions, while the enlarged blur can add paint cost. No repeated forced layout was found in the rail builder. Rail entrances animate opacity/transform. | Inspect GPU/compositing traces before changing the cover treatment. Retain reserved dimensions and lazy offscreen media. **performance**, **animation-performance**, **motion-design**. |

## Capacitor findings

| ID and severity | Finding and source | Evidence | Proposed fix and skill |
| --- | --- | --- | --- |
| C1 · Medium | Web shell uses iPhone inset floors on Android · `index.html:110–130,271–289`, `android/variables.gradle:4`, `capacitor.config.json:4–21` | The shell identifies the native platform but uses the same 48 px top and 26 px bottom minimums for all adaptive shells. Android to target SDK 36 is edge-to-edge. Capacitor 8.4.3 has SystemBars inset support, and the rendered shell needs verification across WebView versions, gestures, three-button navigation, cutouts, and keyboard insets. | Confirm computed insets on the emulator and retain iOS fallbacks when scoping any Android override. **capacitor-app-development**, **capacitor-best-practices**. |
| C2 · Low | Status bar icons can have low contrast during Android cold launch · `backend/lorefy-native-runtime.js:322–329`, `project-memory/sessions/2026-12-05-Audit-Privacy-Fixes.md:477–484` | The Android handoff reported dark icons on the dark loader for 3–5 seconds with a saved light theme. The source applies the saved scheme to SystemBars before the app paints. The emulator result is historical. | Verify bar style at splash, first painted frame, and theme change before changing native timing. **capacitor-best-practices**, **capacitor-app-development**. |
| C3 · Low | Back and keyboard behavior need WebView verification · `backend/lorefy-native-runtime.js:332–359`, `modules/lorefy-community.js:916–933`, `android/app/src/main/AndroidManifest.xml:10–18` | Back prioritizes visible dialogs, then page actions and history. The composer listens to visual viewport resize and scroll. Android interaction with the IME and sheet stack depends on native event delivery. | Repeat system Back from an open keyboard, stacked sheet and Home; check whether the focused input stays reachable in portrait and landscape. **capacitor-app-development**, **web-accessibility**. |

The installed Capacitor core, CLI, iOS, and Android packages are all pinned to 8.4.3. The source config points at the generated shared web bundle and has no development server URL. The locally generated Graphify AST connects the Android activity and lists the Android Back and SystemBars functions. [Capacitor 8 System Bars](https://capacitorjs.com/docs/v8/apis/system-bars) · [Capacitor 8 App](https://capacitorjs.com/docs/v8/apis/app)

## Supabase and Postgres findings · report only

| ID and severity | Finding and source | Evidence | Proposed follow-up and skill |
| --- | --- | --- | --- |
| D1 · Medium | Reader substring lookup lacks a matching index in the checked-in history · `backend/lorefy-backend.js:581–596`, `supabase/migrations/20261009122012_public_profile_appearance.sql:27–34`, `supabase/migrations/20260813120306_internal_policy_helpers.sql:132–156` | People search calls the wrapper RPC, which delegates to substring predicates on lowercased username and display name. The B-tree on normalized username supports equality and uniqueness. It cannot satisfy these substring predicates. A top-20 result cap does not cap the candidates examined. | Inspect the deployed definitions and plans for representative terms and larger cardinality before proposing trigram indexes and matching operators. Preserve exact matching, case behavior, privacy, and block checks. **supabase-postgres-best-practices**. |

The sampled reader search definition checks authentication, public visibility and both block directions. Follow rows have owner-scoped RLS in `supabase/migrations/20260813000911_public_reader_discovery.sql:15–32`. Inbox has owner RLS in `supabase/migrations/20260828204500_notifications_foundation.sql:62–68` and a cursor index in `supabase/migrations/20261113055739_notification_mentions_inbox.sql:73`. Checked-in SQL provides historical definitions. Deployed schema, RLS behavior and query plans were outside this read-only review. [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Baseline commit gate

`npm.cmd test` returned 3,875 passes and three failures on the clean branch. In addition to the two allowed failures, “builds TestFlight from the complete Capacitor app instead of the Expo demo” failed at `tests/apple-release-package.test.js:103`. The checked-in `ios-web/uploads/` list is missing catalog parts 211–243 present in `uploads/`. Synchronizing the generated files is assigned to the reviewer. The third baseline failure prevents commits under this task's gate.

## Done

The source fixes and this audit are in the working tree on `codex/ui-ux-pass`. No issue or audit commit was created. `888e195` is the unchanged branch tip.

- **A1 and A2.** Discovery cards expose their native button roles in both languages. Enter on “See more” focuses the selected Community tab. Activating a review preview still focuses its full article.
- **A6 and U3.** Review-chip text uses shared ink on the existing tier tint. The sampled minimum rose from 3.92:1 to 5.80:1 across 14 theme configurations. The 320 px header shows the full English and Arabic tab labels. Chromium measured every visible header control at 44 × 44 CSS px or larger with no overlap. The narrow English layout uses a static selected fill for the unequal tab widths.
- **U1.** Independent Home rails expose localized loading and failure status. Keyboard retry keeps a focus path to the result or the retry action. A successful empty result leaves no visible placeholder.
- **P1.** Home paints a same-count refresh after focus leaves the current card. A superseded response cannot repaint newer results.

`node --test tests/home-rails.test.js tests/version-consistency.test.js` passed all 12 checks. Chromium passed four Arabic and English demo combinations at 320 and 390 px, including reduced motion, the error-to-retry path, focus handoff, native button names, and same-count updates. Simulated provider responses make these checks reproducible without service data. The final `npm.cmd test` run reported 3,879 passes out of 3,883.

## Not done

- **Commit gate.** The clean branch's extra release-package failure blocks every commit. With the source entry and cache updated, `tests/profile-fade-cover-polish.test.js:43` also detects the expected byte difference against the generated native entry and service worker. The two authorized baseline failures remain. The reviewer owns native synchronization.
- **A3–A5, A7, and U2.** The legacy picker is hidden, the chapter targets need a populated device route, and the brief theme transition, reduced-motion press details, and startup announcement remain follow-up items.
- **P2–P4.** Home DOM scans, loading order, and artwork blur need a device performance trace to attribute cost before a wider change.
- **C1–C3.** Android edge-to-edge behavior, status bars, and IME/Back ordering need the reviewer's emulator pass. Device screen-reader output and larger system text remain unverified.
- **D1.** The reader substring lookup was report-only. No deployed query plan or RLS behavior was tested.

## Round 2

Chromium checks use the local demo, blocked external requests, and a 320 CSS px viewport unless a row gives another size. The review used Lorefy’s existing design and motion tokens and the [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md).

### Explore and search

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-E1 · Medium | Explore view tabs lack arrow-key navigation · `modules/lorefy-explore-studio.js:908` | Before the fix, Arrow Right on Browse in English and Arrow Left in Arabic left Browse selected and focused. Both tabs were in the Tab order. Search mode tabs already handled arrows and Home/End. | Reuse the search tab keyboard handler and give the selected Explore tab the only tab stop. Chromium verified arrow selection and focus, Home/End, and retained search tab navigation in both languages. **web-accessibility**, **UI UX Pro Max**, **Ponytail**. |

### Work detail

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-W1 · High | Chapter editor loses keyboard focus · `modules/lorefy-chapter-detail.js:284,334,386,417,433` | Opening the first Berserk chapter by keyboard detached the focused row and tried to focus a retired star control. Chromium found zero focused elements in either language. Range selection, cancel and jump also replaced the active control. | Focus the native chapter slider on open, jump and resume. Return focus to the chapter row on cancel and retain focus on the selected range chip. Chromium verified open, slider arrows, close, range and jump in Arabic and English. **web-accessibility**, **systematic-debugging**, **Apple Design**. |
| R2-W2 · Low | Parts of the chapter review use Arabic strings on the English route · `modules/lorefy-chapter-detail.js:244–288` | The comment label, placeholder, spoiler label and quote action include hard-coded text. The same form exposes a localized slider and save action. | Localize the remaining editor copy using the module’s existing translation helper. This pass includes the chapter cancel control with R2-W1. **accessibility**, **web-design-guidelines**. |
| R2-W3 · Medium | Review character options have no selected state · `modules/lorefy-growth-features.js:5707–5715` | Choosing Guts in the Berserk review changed the Add badge to a checkmark. Chromium exposed the button as “G Guts ✓” and reported no toggle state in either language. | Give each option a stable character name and update its pressed state alongside the visible checkmark. Chromium verified the transition in Arabic and English. The unit regression covers selecting, removing and retaining unchanged result rows. **accessibility**, **test-driven-development**, **Ponytail**. |

The chapter control uses a 0–5 native slider in quarter steps. The work review editor also uses a 0–5 feather scale with quarter-step +/- controls. Chromium verified the 0.25 step, the zero display after Not for me, and navigation to Reviews in Arabic and English. Existing score and storage contracts stay in place.

### Library, shelves and lists

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-L1 · Medium | Clearing the Library search drops keyboard focus · `modules/lorefy-library-cinema.js:133–137` | Enter on Clear search empties the field and removes the focused button. The field was unfocused afterward in Arabic and English. | Focus the existing search input after clearing and keep the same query callback. A focused unit regression and 320 px Chromium runs passed in both languages. **web-accessibility**, **test-driven-development**. |

The demo Library filter and search controls had 44 px or larger targets at 320 px. Existing Library shelf, profile list keyboard and list navigation tests passed. The browser search reproduction used an empty demo library.

### Profile and public profile

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-P1 · Medium | Reader library clear action drops dialog focus · `modules/lorefy-public-profile.js:422–428` | With a synthetic reader library, a no-match query shows Clear search. Enter removes that button and leaves the dialog without a focused control. This reproduced in both languages. | Return focus to the existing search field so the next query can be entered immediately. The public-profile regression test also verified that clearing resets the result batch. **web-accessibility**, **test-driven-development**. |

Owner profile header actions and the three section tabs were named and at least 44 px tall in the local demo. The share editor and decoration store source already handle Escape and restore focus. The work share editor passed tab arrow navigation and Escape focus return in Arabic and English. Full decoration artwork, canvas export, and native share-sheet verification remain open.

### Community feed and composer

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-C1 · Medium | The English post composer exposes Arabic names · `modules/lorefy-community.js:876–904` | Chromium announced the English route’s dialog, field, Cancel, Publish and attachment controls in Arabic. Arabic text typed in English used LTR, and Latin text typed in Arabic used RTL. | Use the existing bilingual copy helper and automatic direction on the post field. Both accessibility trees and opposite-language draft directions were verified. Escape returned focus to Create post in both locales. **accessibility**, **web-design-guidelines**. |
| R2-C2 · Medium | The Community post field has no keyboard focus indicator · `styles/lorefy-community.css:860`, `styles/lorefy-home-cinema.css:160`, `styles/lorefy-design-system.css:493` | Chromium matched `:focus-visible` on the active text field while computing outline style `none`. Three component styles suppressed the shared focus indicator. | Remove those overrides so the shared 2 px theme outline applies. Verified in Light, Dark, Lavender Light and a custom dark theme in both languages at 320 px. **web-accessibility**, **Ponytail**. |

The sampled review card actions had localized names and 44 px touch targets in both directions. Feed sorting and review composer behavior were kept within their existing routes.

### Notifications inbox

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-N1 · Medium | Refresh drops keyboard focus while the inbox loads · `modules/lorefy-notification-center.js:71,80` | A controlled 70 ms busy state applied to the mounted inbox moved focus off Refresh, and completing the refresh did not recover it. Confirmed in Arabic and English. | Keep the refresh button focusable with its busy and disabled states announced. Ignore repeat activation while busy and preserve the pending styling. The simulated browser refresh and regression test both passed. **web-accessibility**, **test-driven-development**. |

The empty demo inbox exposes localized category names and an empty status. Existing notification navigation tests cover receipt routes. Live receipt paging and Android push delivery remain outside this evidence.

### Settings and interface

The Settings sheet and Customize appearance tab exposed localized dialog names. In both languages at 320 px, selecting Light and Lavender updated the pressed state. An invalid hex value displayed an associated error. Applying `#5187bd` returned focus to the color field and saved `custom-light-5187bd` to local storage. The Home motion row below records a gap in the app’s Reduce motion setting. **UI UX Pro Max**, **ui-design**, **taste**, **frontend-design**.

### Onboarding and sign-in

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| R2-S1 · Low | Sign-in language button announces an English label in Arabic · `auth/lorefy-auth.js:15` | On the signed-out demo, Chromium announces “Language” in both locales. The visible button reads EN in Arabic and ع in English. The provider and legal controls have localized names. Signed-out page width was 320 px with no horizontal overflow and targets of 44 px or larger. | Use a localized action name indicating the destination language when the sign-in UI is next edited. **accessibility**, **web-design-guidelines**. |

Onboarding UI source and existing choice, RTL and reduced-motion tests were reviewed. Browser evidence here covers the signed-out entry. Provider login and onboarding completion were excluded from the browser run.

### Home follow-ups from Round 1

| ID and severity | Finding and source | Evidence | Fix and skill |
| --- | --- | --- | --- |
| U2 · Low | Rail press feedback scales cards in reduced motion · `styles/lorefy-home-rails.css:68,110` | Chromium measured 0.97 scaling on the release card and 0.98 on the trending row while pressed, under both system reduction and Lorefy’s own switch. | Disable press scaling for either preference. A release or review card shows an ink-colored outline, while a trending row retains its fill. Chromium verified fixed geometry and visible feedback for releases and trends in both languages. **ui-animation**, **motion-design**, **Apple Design**. |
| A5 · Low | Theme changes briefly obscure the selected Home tab · `styles/lorefy-home-rails.css:16–26,49` and `styles/lorefy-ui.css:39–42` | The label and narrow English button inherited color transitions while the palette changed. The minimum sampled text contrast across 14 theme transitions was 1.01:1 in English and 1.03:1 in Arabic. | Update the tab foreground and fill together while keeping the indicator’s transform transition. Immediate and 80 ms Chromium samples were at least 10.11:1 in both locales across Light, Dark, five presets in both modes, and two custom colors. **accessibility**, **ui-design**, **ui-animation**. |

### Performance and platform review

The focused Explore performance tests passed for one-pass ranking, incremental index warming and alias refresh. Library and public-profile tests passed for bounded card batches and reuse of the resolved collection on unrelated renders. The character picker regression verifies that a selection updates its badge and pressed state without rebuilding its candidate rows. **performance**, **vercel-react-best-practices**, **Ponytail Review**.

The notification refresh change sits in the shared renderer. The existing native runtime passes its busy state to that renderer and retains receipt routing and paging. The local Android source graph identifies `MainActivity` as the native entry. This pass relies on Chromium evidence for the shared interface. The review of the checked-in reader lookup and inbox SQL remains read-only. **capacitor-best-practices**, **capacitor-app-development**, **supabase-postgres-best-practices**.

## Round 2 — Done

| Commit | What the user gets |
| --- | --- |
| `421dd79` | Arrow keys and Home/End select Explore views and keep keyboard focus on the active tab. |
| `b6d8d8b` | Chapter open, jump, range selection and cancel keep focus on the appropriate control. |
| `5ecb402` | Clearing Library search returns focus to the input. |
| `f0a1837` | Clearing a reader’s library search keeps focus inside the dialog. |
| `e92f9d9` | The Community post composer speaks the active language and follows the draft’s direction. |
| `b59828c` | Refreshing notifications keeps focus on Refresh and ignores repeated activation while busy. |
| `8ca6d2c` | Home rail press feedback respects system and in-app reduced motion. |
| `6cd1cc8` | The selected Home tab stays readable through theme changes. |
| `2877ff3` | The Community draft field shows the shared focus outline. |
| `e9103f8` | Character choices in work reviews announce their names and selected state. |

Focused tests and version consistency passed before every source commit, allowing the established work-votes assertion failure in the chapter test group. The final `npm.cmd test` run passed 3,881 of 3,884 checks. The three allowed failures were the work-votes assertion and the generated iOS web-copy comparisons in `apple-release-package.test.js` and `profile-fade-cover-polish.test.js`.

## Round 2 — Not done

- **R2-W2 and R2-S1.** Finish the remaining chapter English copy and the sign-in language name in a targeted follow-up. Both findings are low severity.
- **Device verification.** The reviewer still needs Android emulator and TalkBack checks, including OS back and keyboard insets. VoiceOver, native shares and push delivery also remain unverified. The reviewer owns synchronization of generated native assets.
- **Broader data and media coverage.** The browser work used fixtures. Live provider search and notification paging, every decoration and export template, and authenticated onboarding completion remain open.
- **Performance.** Reproducible source work budgets and the local browser checks support the reviewed interactions. Native startup, long feeds, large collections and artwork compositing still need representative traces. Round 1’s P2–P4, C1–C3 and D1 remain open.

## Reviewer note

- `2877ff3` (composer focus outline) was undone after the emulator check: the restored outline drew a white box
  around the whole full-screen composer while typing. The text caret already shows where focus is.
