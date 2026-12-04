---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Glass Folders

The owner sent a reference video and asked for the profile Lists tab folders to
change size, shape and behavior to match it. This supersedes the open-folder
artwork (back, front, feature poster, wordmark) from
[[sessions/2026-11-30-Apple-Profile-Controls]]. Storage, privacy, owner menus,
detail view and navigation are unchanged.

## What changed

- [Profile sections](../../modules/lorefy-profile-sections.js) `folderPreview` now
  draws up to three covers in `.lf-profile-folder-covers` under one frosted
  `.lf-profile-folder-glass` pocket. An empty folder shows the kind icon on the
  glass. Name, count and privacy sit centered under the pocket.
- [Styles](../../styles/lorefy-profile-sections.css): grid
  `auto-fill, minmax(min(100%,132px),1fr)` (2 columns on phones, more when wide).
  Covers are 2:3, tilted, and peek above the pocket; RTL mirrors the tilt with
  `--fold-tilt`. Press or keyboard focus fans the covers out with
  `--lf-spring-bounce`; hover does the same only on fine pointers. Reduced motion
  dims on press instead; reduced transparency makes the glass solid.
- When a profile has both works and character folders, iOS pills (All, Works,
  Characters) filter them. `filterFolders` fades non-matching folders out with a
  blur (200 ms) and back in (320 ms), or switches instantly under reduced motion.
  The choice lives in `state.folderFilter` for the session only.

## Evidence and limits

- Tests: profile-list-media, work-list-presentation, cover-media; full suite 3747 pass.
- `node qa/profile-folders-browser.cjs` passed 5 cases (ar 320 dark, ar 390 custom light
  immersive, en 440 light reader, en 768 custom dark, en 844 dark reader). Needs a
  Playwright module via `LOREFY_PLAYWRIGHT_MODULE`; run with a wrapper that set
  `executablePath` to the installed headless shell 1248.
- In-app browser: Arabic light and English dark checked by hand, including the filter.
- No native build and no device check.
