---
'@iris-ui-kit/icons': minor
---

Move optional icon runtime to sub-paths.

The base `@iris-ui-kit/icons` entry now carries only the glyph data, node
normalization and types (~6.5KB gzip instead of ~13KB). Optional runtime moved:

- `@iris-ui-kit/icons/registry` — `createIconRegistry`, `defaultIconRegistry`, `resolveIcon`
- `@iris-ui-kit/icons/provider` — Iconify fetch provider + errors
- `@iris-ui-kit/icons/picker` — icon-picker categories/query helpers
- `@iris-ui-kit/icons/render` — `renderIconSvg`
- `@iris-ui-kit/icons/theme` — `resolveThemedIcon`
- `@iris-ui-kit/icons/default-set` — the whole-set `defaultIcons` preset

0.x minor is the breaking-change channel; adapter packages re-export the same
runtime from their own barrels, so adapter consumers keep their import paths.
