---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Author Pages, Ratings, Top Authors and Author Lists

The owner asked for author ratings, a Top authors row in the profile under Favorite characters,
a full author page from search, built with ui-ux-pro-max and apple-design, and then author
folders in the Lists tab.

## What exists

- [Author page module](../../modules/lorefy-author-page.js) with [its styles](../../styles/lorefy-author-page.css).
  Ratings live in `lorefy.user.authorRatings.v1` (`{authorKey:{name,score,ts}}`), Top authors in
  `lorefy.user.profileTopAuthors.v1` (at most 4, https images only). Both are `lorefy.user.*`, so
  account sync carries them. Ratings are personal; there is no community average.
- The page is a full-screen push dialog in `#screen`. It sets the other parts of the screen inert,
  restores focus, and slides in from the trailing edge and out the same way. It shows: a hero
  portrait, a 5-star radio group (tap the chosen star to clear), the Top toggle, stats (works,
  formats, years, in library), About (Wikipedia English intro plus Wikidata born/died/country/
  occupation through `LorefyDataProxy` wikipedia/wikidata), an In-your-library rail, and a works
  grid with a format filter. `LorefyProductTools.openAuthor` hands off to it; the old sheet is
  kept as a fallback.
- Search shows up to 2 author rows above the results (`SearchMatch`, injected in lorefy-app.js).
- Catalog names arrive as "Miura, Kentarou"; `displayName` shows "Kentarou Miura" and
  `authorKey` (exported from product-core) ignores word order.
- A Wikipedia search fallback is kept only if its intro names one of the author's catalog works,
  so a namesake's photo and bio are dropped. A direct title match is trusted.
- Messages use `LorefyUI.toast` (product-tools). `LorefyToast` never existed, which the review caught.
- `matchAuthors` scans 600 works by default (search passes its own results); the picker and
  author lists pass `Infinity` to scan the whole catalog.
- [Profile lists](../../modules/lorefy-profile-sections.js) gain a third kind, `authors`
  (`KINDS` maps kind to icon). Items are `{id:'author:<key>', workId:''}`; names open the author
  page, and portraits are round.
- Production (owner-approved, 2026-12-04): [migration 20261204180000](../../supabase/migrations/20261204180000_profile_author_lists.sql)
  lets `get_public_profile_lists` project `authors`; before it, every non-character kind came back
  as `works`. Applied from the Supabase SQL editor on qsroxmltioxqozmykens because the Supabase
  connector sees another account and no CLI is installed. Before: deployed body md5 (CR removed)
  1fba696a… matched 20261011134708. After: 470573c1… matches the new file; security definer,
  search_path, anon without execute and authenticated with execute are unchanged. The SQL editor
  does not record the version in `supabase_migrations.schema_migrations`; the file is
  `create or replace`, so a later `db push` re-runs it harmlessly. The client no longer guesses
  the kind from `author:` item ids. The file was first numbered 20261204150000, which collided
  with ink_ledger; it is now 20261204180000 (the SQL is the same).
- Visitors (owner-approved, same day): [migration 20261204190000](../../supabase/migrations/20261204190000_profile_top_authors.sql)
  adds `get_public_profile_top_authors`: the owner's Top authors (at most 4, https images) and the
  owner's score for each, with the lists function's visibility guards; it reads only the two author
  keys. `getPublicProfile` calls it after the lists step and its account check, then checks the
  account again; a failure gives `[]` and hides the shelf. The visitor page shows it under Favorite
  characters (`lf-reader-top-authors`); a tile opens the author page. Applied from the SQL editor:
  body md5 07be1d26… matches the file, anon cannot execute, authenticated can, and a call with a
  random id returns `[]`.
- `supabase_migrations.schema_migrations` on production has 46 rows ending at 20261029194223 and
  already differs from the local files, so neither migration was recorded there.
- `authorKey` folds Japanese romanization (ou→o, uu→u, oo→o): Eiichirou Oda, Eiichiro Oda and
  Oda Eiichirō are one author everywhere `authorWorks` matches. Keys changed (kentarou miura →
  kentaro miura); only today's unshipped ratings used the old keys.
- Portraits (commit after ffe5942): `info()` takes the English Wikipedia lead image, then Wikidata
  P18 (`commonsImage`, a Commons `Special:FilePath` thumbnail), then AniList staff through the
  `anilist` gateway (`aniListPortrait`/`staffImage`). AniList is searched by full name, then by
  the shortest name part; a hit needs the same `authorKey` after removing hyphens (Yong-Je Park =
  Yongje Park, Eiichirou = Eiichiro) on its full, native or alternative name, a writing/drawing
  occupation or none, and not AniList's `default.jpg`. With no Wikipedia person, `info()` still
  returns a minimal result carrying only the image. Probe 2026-12-04: English Wikipedia had no
  photo for Eiichiro Oda or Kentaro Miura; AniList had both, plus Akutami, Fujimoto, Urasawa,
  Park Yong-je, Mo Xiang Tong Xiu and Stan Lee; Chugong has only the placeholder. Alan Moore is
  not on AniList (Wikipedia covers him).

## Evidence and limits

- [Author page test](../../tests/author-page.test.js) and the authors and migration tests in
  [profile sections test](../../tests/profile-sections.test.js); full suite 3760/3760; [profile read session test](../../tests/profile-read-session.test.js)
  covers the account check around the new call. Visitor shelf captured in card (Arabic light) and
  cinema (English dark).
- Chromium 390px, Arabic light and English dark: picker, profile row, author page, rating,
  search rows, opening a work, author list create/save/open/author link, the 4-author message.
  `qa/profile-display-browser.cjs` and `qa/profile-folders-browser.cjs` 5/5 pass.
- The bio is English Wikipedia only. Visitor tiles without a saved image show initials (the owner's
  page saves images as it loads them). A 429 from the
  gateway after repeated runs returned null info without errors. Not tested on a device.
