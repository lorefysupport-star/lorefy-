# Apple Design audit fixes

- Community thread navigation releases page isolation while visiting a reader,
  then restores the conversation, scroll, draft and focus on Back. Review
  feedback names and selection state now exist on first render.
- Library Add opens a dedicated work search and Cancel returns to the filtered
  library. Format selection stays visible outside display options. Repeat cover
  failures use quiet placeholders and section retry alongside individual retry.
- Legal links in the auth entry are real links with separate offline cache
  entries. Work cover and character commands live in More, search sort and the
  favorite cover editor have larger touch targets, and inbox empty copy is
  specific to its filter without replacing the existing offline state.
- Run `node qa/apple-audit-fixes-browser.cjs` for the local browser regressions.
  All 3,628 source tests passed. Source assets were mirrored to both iOS web
  bundles; no build, production request, or device certification.

Source: `modules/lorefy-community.js`, `uploads/files/lorefy-app.js`,
`modules/lorefy-library-cinema.js`, `modules/lorefy-explore-studio.js`,
`modules/lorefy-cover-media.js`, `modules/lorefy-chapter-detail.js`,
`auth/lorefy-auth.js`, `sw.js`, `modules/lorefy-notification-center.js`.
