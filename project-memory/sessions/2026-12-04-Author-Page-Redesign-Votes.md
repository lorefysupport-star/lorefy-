---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Author Page Redesign and Likes/Dislikes

The owner asked for a better author page design and for likes and dislikes on authors "so there is
debate". Follows [[sessions/2026-12-04-Author-Pages]] and [[sessions/2026-12-04-Updates-Taste-Banners]].

## What changed

- [Author page](../../modules/lorefy-author-page.js) and [its styles](../../styles/lorefy-author-page.css):
  - Hero: Follow and Add to Top are two capsules under the name (Follow filled until followed).
  - "At a glance" is one sideways strip with hairline dividers (works, formats, years, in library,
    then born, died and country once Wikidata loads). It replaces the four boxed stats and the
    About fact boxes. Values use `dir=auto`, which fixes the reversed "2020–1994" year range in Arabic.
  - "Readers' verdict" card: Like and Dislike with shared counts, a split bar, "54% liked · 107
    votes", a "Divisive / مثير للجدل" badge (10+ votes, 40–60% likes), and the personal stars below.
    A pressed vote is a tint of its own color (the solid pink dislike had poor contrast in dark).
  - About is one card: bio, then More and the Wikipedia credit on one row.
- Votes: `tally`, `verdictOf` and `cleanVotes` are pure and exported. Voting is optimistic; a failure
  restores the previous counts with a toast. A vote made while the first load is in flight wins over it.
  Signed-out readers see the buttons and "Sign in to vote"; counts load only when signed in.
- Server: [migration](../../supabase/migrations/20261204200000_author_votes.sql) `author_votes`
  (author_key, user_id, vote ±1; PK on both; RLS on, no direct grants), `get_author_votes(text)` and
  `set_author_vote(text, integer)` (0 clears), authenticated only, rate limited by
  `private.consume_reaction_quota()`. Votes cascade away with the account.
  [Backend](../../backend/lorefy-backend.js) `getAuthorVotes` / `setAuthorVote` use the same
  account-switch guards as the Ink calls.
- Pins `20261204-author-votes-v1` (author page js/css, backend); SW cache `...-author-votes-v38`.

## Evidence and limits

- [Author page test](../../tests/author-page.test.js) adds vote math and migration guard tests;
  full suite 3771/3771.
- Headless Chromium 390px, Arabic dark and English light/dark, with the vote API stubbed (58/49):
  like then dislike moved one vote, the bar and note updated, the badge showed, no page errors.
- Applied to production on 2026-12-04 through the dashboard SQL editor (same SHA-256 as the file;
  not recorded in `supabase_migrations.schema_migrations`, like the other dashboard applies). Checked
  live: RLS on, no table grants, anon cannot execute either function, both are security definer.
  A self-aborting block as the oldest account voted like, then dislike, then cleared (1/0, 0/1,
  0/0) and left 0 rows. Not tested on a device.
