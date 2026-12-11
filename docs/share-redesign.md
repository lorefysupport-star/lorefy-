# Lorefy share image redesign

## Export inventory

Source locations in this table are from the branch before the redesign (`c527805`).

| Entry point | Image and builder | Formats |
| --- | --- | --- |
| `uploads/files/lorefy-app.js:644` work detail | Work poster via `LorefyShareComposer.open`; legacy work sheet falls back to the Share Studio DOM adapter | Composer story, portrait, square; legacy story |
| `uploads/files/lorefy-app.js:275,285–291` profile preference boards | Top works and authors via the composer. Legacy profile board uses `createProfileBoardShelfStoryImage`; `createProfileBoardShareImageWithCovers` prepares a portrait separately. `createProfileBoardShareImage` is a legacy declaration with no active caller. | Composer story, portrait, square; legacy story and prepared portrait |
| `modules/lorefy-growth-features.js:1332,1647,1676` character categories | Ranking via the composer, or Share Studio `buildShelfStoryFile` from the legacy character share/save sheet. `cbSaveImage` has an inline portrait fallback. | Composer story, portrait, square; legacy story or portrait |
| `modules/lorefy-growth-features.js:2508` character top lists | Top characters via the composer; Share Studio and inline canvas fallbacks | Composer story, portrait, square; legacy story or portrait |
| `modules/lorefy-growth-features.js:1987` reading lists | List via the composer; Share Studio and inline canvas fallbacks | Composer story, portrait, square; legacy story or portrait |
| `modules/lorefy-growth-features.js:6742` community review | Review and work cover via the composer; legacy review sheet is discovered by Share Studio | Composer story, portrait, square; legacy story |
| `modules/lorefy-community.js:1119–1140` community post | Attachment list/top, quote (previously a work with a custom label), or text post (previously a review with a custom label). Attachment fallback uses `buildCommunityPostFile`. | Composer story, portrait, square; attachment fallback story |
| `modules/lorefy-share-studio.js:607,747–807` legacy share adapters | Profile preference, character, review, and work rails use `buildShelfStoryFile` or reuse its prepared image. | Story |
| `modules/lorefy-growth-features.js:2740,2757,2901,3089,3236` yearly recap | `wrSharePoster` encodes the `wrRecapPoster` canvas; the recap has its own style switcher. | Story |

Composer PNG sizes are 1080 × 1920, 1080 × 1350, and 1080 × 1080. The profile
share path exports preference boards. No separate avatar/banner profile image
export or standalone character detail image export was found. The reading
diary share action sends text, including for diary milestones and quotes
(`modules/lorefy-reading-diary.js:154–169`). Upload canvases resize and
encode artwork for storage.

There is no monthly summary share. The yearly recap already reads the
account-scoped `lorefy.user.readLog.v1` and aggregates chapter counts by local
date (`modules/lorefy-growth-features.js:3014–3025`). It can support a monthly
chapter count, active days and a daily chart alongside the current recap.
The daily log does not provide historical attribution by work.

## Plan

1. Review eight prompt-only concept mockups. Keep them under
   `docs/share-redesign/mockups/` as design references.
2. Keep the existing editor and share/save flow. Replace its canvas drawing
   with six print layouts: Poster, Editorial, Ticket, Shelf, Grid and Night.
   Map each saved template ID in place. Keep existing font, profile, rating,
   photo and custom color controls.
3. Give covers the largest visual role across work and collection cards.
   Use warm paper, ink, muted accents and sampled cover colors. Give reviews
   room for copy, give quotes a book-page setting, and make recap stats the
   largest type on the card. Use the same small Lorefy signature throughout.
4. Pass the content type explicitly where callers know it. Localize labels,
   ranking numbers and optional item ranges, including Arabic readings of
   mixed-script titles. Keep pagination in order, usable text sizes and
   undistorted covers.
5. Share the canvas system with the older builder entry points and recap.
   Add a monthly export using the existing dated log and recap screen.
6. Verify source in the local Chromium demo, record contact sheets for the
   output matrix, and run the focused and full tests.

## Art direction

The eight [mockups](share-redesign/mockups/) use prompt-only placeholder art.
The runtime uses the selected work covers and character portraits. The
editorial mockup was regenerated after review to remove the decorative text
in the masthead. Canvas typesets labels and numerals from the actual data.

| Card | Direction selected | What carries the image |
| --- | --- | --- |
| Work and preference board | [Poster](share-redesign/mockups/01-poster.png) | One cover sets the palette. A large title and a single rating give the artwork room. Board rows preserve the chosen order. |
| Top works and authors | [Editorial](share-redesign/mockups/02-editorial.png) and [Grid](share-redesign/mockups/04-cover-grid.png) | The paper index prioritizes legible names and ranks. The dark record-shop grid prioritizes the cover mosaic. |
| Review | [Ticket](share-redesign/mockups/03-ticket.png) | Ochre stock and a perforated edge frame the actual review and rating. The export fills the frame so the text stays readable. |
| Work list | [Shelf](share-redesign/mockups/05-shelf.png) | The layout borrows the varied heights and vertical titles of manga spines. A print strip uses each work's own cover. |
| Character ranking and top picks | [Character ranking](share-redesign/mockups/06-character-ranking.png) | Equal portraits and large ranks make the order obvious while preserving each character's name. |
| Year and month recap | [Recap](share-redesign/mockups/07-year-recap.png) | The chapter count leads. A compact bar chart shows when the reader was active. Annual cards can use rated works as a cover strip. |
| Quote and text post | [Quote](share-redesign/mockups/08-quote.png) | The quote or post is the focal point. A rule, source attribution and compact footer give it room. |

Night Print is an alternate ink-and-paper palette derived from the lead
cover. Every layout uses the same small corner wordmark. The score uses
Lorefy's existing five-point scale.
