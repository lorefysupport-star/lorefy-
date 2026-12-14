---
kind: session
date: 2026-12-14
status: source-reviewed
source_commit: e38d29fc
---
# Theme-coloured rating feathers

The [shared icon table](../../index.html) defines the rating silhouette for SVG and Canvas. Existing names resolve to that geometry for older controls. The pixel wordmark, embedded illustrations, reader text and imported column names are independent. See [[systems/Appearance-Bundles]].

[Theme tokens](../../modules/lorefy-design-system.js) distinguish standard surfaces from dark artwork. App and print exports follow the selected theme, with a contrast adjustment on paper. Explicit card colours override the accent. [Share Composer](../../modules/lorefy-share-composer.js) clips partial fills from the reading edge. [Print frames](../../modules/lorefy-share-frames.js) preserve the numeric score and the hide-rating choice. External storage updates apply the latest palette directly so a recent tap cannot trigger a second reveal.

Browser checks covered the editor in 32 modes, exported reviews, the Arabic and English frame matrix and isolated community attachments. See [rating tests](../../tests/rating-feather.test.js), [frame tests](../../tests/share-frames.test.js), [[14-Feature-Coverage]] and [[10-Open-Questions]]. No account data, existing posts or remote releases were modified.
