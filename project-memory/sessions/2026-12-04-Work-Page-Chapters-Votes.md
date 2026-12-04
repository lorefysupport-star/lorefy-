---
kind: session
status: source-checkpoint-service-applied
date: 2026-12-04
---
# Work Page: Compact Chapters and Likes/Dislikes

The owner asked to improve the whole work page, "especially the chapters", and to add Like and
Dislike for a work with counts everyone can see. Follows
[[sessions/2026-12-04-Author-Page-Redesign-Votes]], whose vote math this reuses.

## What changed

- Work votes: `LorefyWorkVotes` in [the review editor module](../../modules/lorefy-review-editor.js)
  replaces `LorefyWorkDislikes` in the header metrics: two equal capsules (Like / Dislike with
  counts), a like-share bar, "80% liked · 1,550 votes" and a "Divisive" mark. It uses
  `LorefyAuthorPage.cleanVotes/tally/verdictOf`, so both pages count the same way. Optimistic;
  a failed save restores the earlier counts with a toast. Signed-out readers get "Sign in to vote".
- Superseded: the public "Dislikes" number (count of public reviews rated as explicit dislike,
  see [[sessions/2026-10-28-Local-Work-Dislike]]) is gone from the header, and so are
  `countWorkDislikes` and `localDislikeCount`. The explicit review dislike itself is unchanged.
- An empty source rating ("—") is hidden (`data-empty`) instead of showing "— out of 5".
- Server: [migration](../../supabase/migrations/20261204210000_work_votes.sql) `work_votes`
  (work_id ≤200, user_id, vote ±1), `get_work_votes(text)`, `set_work_vote(text, integer)`, the
  same guards as `author_votes` (RLS, no grants, authenticated only, reaction quota).
  [Backend](../../backend/lorefy-backend.js) `getWorkVotes` / `setWorkVote`.
- Chapters ([module](../../modules/lorefy-chapter-detail.js),
  [styles](../../styles/lorefy-chapter-detail.css)):
  - Root cause of the giant chapter images: `--work-chapter-art` was only defined for rows without
    art, so rows with real chapter art got an invalid width and stretched full width. The cinema,
    layout and experience overrides of the row were removed; the base stylesheet owns the row.
  - Compact rows (~76px): 52×68 art, or a number tile when there is no chapter art; "Chapter N",
    title, meta; a round read check beside the row (44px, `aria-pressed`). Read titles are muted,
    the next unread row has an outlined tile and an "Up next" badge. "Rate now" on every row is gone;
    the rating line shows only when there is a rating or note.
  - The range dropdown became a sideways row of chips (ranges of ten), active chip filled and
    centred, read ranges tinted. The jump-to-number form stays.
  - The chapter credit line is now translated in English.
- Pins `20261204-work-votes-v1` for the 8 changed assets; SW cache `...-work-votes-v39`.

## Evidence and limits

- [Vote tests](../../tests/work-dislike.test.js) cover sign-in prompt, optimistic tap, server
  total, failure restore and the migration guards. Full suite 3756/3756.
- Headless Chromium 390px, Arabic dark and English light, votes stubbed: like sent once and pressed,
  Divisive shown at 5/5; marking chapter 3 made 1–3 read and 4 "Up next"; tapping 21–30 showed
  chapters 21–30 with the chip in view; no page errors. Page height on the chapters tab went from
  8022px to 4546px for One Piece.
- Applied to production on 2026-12-04 at the owner's request, through the dashboard SQL editor (same
  SHA-256 as the file, 8d334c97…; not recorded in `supabase_migrations.schema_migrations`). Checked
  live: RLS on, no table grants, anon cannot execute either function, both are security definer.
  A self-aborting block as the oldest account voted like, dislike, then cleared (1/0, 0/1, 0/0)
  and left 0 rows. The app change itself is not committed or shipped. Not tested on a device.
