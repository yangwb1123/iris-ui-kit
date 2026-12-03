---
'@iris-ui-kit/core': patch
'@iris-ui-kit/react': patch
'@iris-ui-kit/vue': patch
'@iris-ui-kit/solid': patch
'@iris-ui-kit/svelte': patch
---

Keep pinned columns stable while a table is scrolled horizontally.

- Rows (header, body, summary, footer, group and detail rows) now span the full
  column-track width (`max-content` with `min-width: 100%`). Previously the row
  box was only as wide as the viewport, so a sticky column was clamped by that
  box near either scroll edge and left/right pinned columns could overlap.
- When at least one leaf column is pinned left, the leading utility tracks
  (row drag, sequence, detail, selection) are now sticky in render order too.
  They already consumed the pinned offset, but were not themselves pinned, so
  scrolling left a blank gap before the first pinned column. With no
  left-pinned leaf nothing becomes sticky.
- Core exports `computePinnedLeadingTrackOffsets` as the single offset source;
  the four adapters only bridge it into their row styles.
