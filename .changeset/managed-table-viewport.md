---
'@iris-ui-kit/react': minor
'@iris-ui-kit/vue': minor
'@iris-ui-kit/solid': minor
'@iris-ui-kit/svelte': minor
---

Add a managed `viewport` scroll surface to `IrisTable` in all four adapters.

`viewport: { height?, minHeight?, maxHeight? }` turns the table root into one
bounded vertical scroll owner (`overflow: auto`, numbers become px, CSS length
strings pass through) and marks it with `data-iris-viewport`. Loading, empty and
error rows therefore share the same sized surface as data, and pinned columns
stick against the root scroller itself. Defaults off; when `virtualScroll` is
set the virtual scroller already owns the height and the option is ignored, so
the two height owners can never compete.

The same release adds `stickyHeader` / `stickyFooter`. Each pins the corresponding
row to the table's scroll surface (header `top: 0`, summary `bottom: 0`) with a
surface background and z-index above pinned cells, so the identity columns and
the header/footer stay visible together. Both default off.
