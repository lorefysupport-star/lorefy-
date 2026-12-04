---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Ink as a currency: wallet page, store balance, new mark

The owner asked for Ink (حبر) to feel like a real currency: the balance at the top of the store, a new Ink
mark, and a redesigned Ink page and store that look consistent. Follows the Ink section in
[[systems/Reading-Library]].

## What changed

- Ink mark: `inkMark(size)` in [the store module](../../modules/lorefy-profile-shop.js), exported as
  `LorefyInkMark`: a drop of ink with a highlight and the brand's four-point sparkle, painted with
  `currentColor`. It replaces the lucide Droplet in the store and in the reading-journey `InkCard`
  ([reader layout](../../modules/lorefy-reader-layout.js)).
- One violet carries Ink (`--ink-tone` #7c3aed light / #b79cff dark, `--ink-solid`, `--ink-soft`) in
  [the store styles](../../styles/lorefy-decoration-store.css): mark, amounts, quest button and progress.
- Store header: in the catalog the balance pill (mark + number, tap opens the Ink tab) replaces the
  Saved shortcut; Saved stays a tab. A product's detail keeps its wishlist button. The Ink tab carries
  the mark. Header columns let the title stay centred with a wider pill.
- The Ink tab and balance no longer need ads: they show for any signed-in reader on the live service
  (`inkTabAvailable`). Only the daily ad quest needs `LorefyAds.available()`.
- Shop holds one Ink state (`loadInk`: `get_ink` + history) for header and tab; a failed refresh keeps
  the last good numbers.
- Ink page: violet wallet card (balance counting up, skipped with reduced motion; "+N today" from
  history; "enough to freeze N days" or Ink left to the first freeze), today's quest, earn list
  (review +5, weekly challenges +50 for three), spend list (freeze 30), and "Recent activity": the last
  8 ledger rows with icon, relative time and signed amount.
- Backend `getInkHistory(limit)`: `ink_ledger` select of reason, amount, created_at, newest first,
  1–50 rows; row security returns only the reader's own rows. No server change.
- Pins `20261204-ink-wallet-v1` for the 5 changed assets, SW cache `...-ink-wallet-v40`.

## Store redesign (owner follow-up, 2026-12-05)

- Catalog: chips are outlined pills, the chosen one filled with ink colour; "Story of the week" is a hero
  card on the collection's own colour (`--shop-accent` glow), frame large and tappable, title 1, a filled
  "Explore" pill; "New arrivals" is a sideways snap shelf of up to six tiles with name and price; the
  product grid is two cards a row on phones (3 at 560px, 4 at 760px), each frame on its pack colour,
  price pill under the name, press scales the tile (not with reduced motion). Sticky tabs got a solid
  blurred material so content no longer shows through.
- Product detail: the stage glows in the pack colour; a large name + New badge sits above the part
  switch; the header shows the collection name instead of repeating the pack name.
- Profile: the store shortcut beside Settings uses lucide shopping-basket and is labelled «المتجر / Store»;
  the settings entry uses the basket too. "Try this look" on other profiles keeps its sparkles.
- Verified headless at 390px: Arabic dark and English light catalog, detail, Ink tab; profile shortcut
  label and icon; no page errors.

## Evidence and limits

- [Tests](../../tests/ink-wallet.test.js): history query shape, size clamp and demo null; balance and
  tab without ads, quest gated on ads. Full suite 3758/3758.
- Headless Chromium 390px with a stubbed live backend and ads: Arabic dark and English light; tapping
  Watch moved 135 → 140 in both the header and wallet and the quest to 2/3; no page errors.
- Not committed or shipped. Not tested on a device or against the real ledger.
