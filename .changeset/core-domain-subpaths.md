---
'@iris-ui-kit/core': minor
'@iris-ui-kit/react': patch
'@iris-ui-kit/vue': patch
'@iris-ui-kit/solid': patch
'@iris-ui-kit/svelte': patch
---

Split the core barrel into a small base plus domain sub-paths.

The base `@iris-ui-kit/core` entry now only carries always-needed primitives
(store, machine, path, i18n, locale, color, date, schema/state, progress, mask,
floating/hover/dismiss/long-press, menu direction, media query, recent filters).
Everything else moved to explicit entries:

- `@iris-ui-kit/core/table`
- `@iris-ui-kit/core/grid`
- `@iris-ui-kit/core/form`
- `@iris-ui-kit/core/data`
- `@iris-ui-kit/core/admin`
- `@iris-ui-kit/core/viz`
- `@iris-ui-kit/core/io`
- `@iris-ui-kit/core/advanced`

This keeps `import { createStore } from '@iris-ui-kit/core'` at ~15KB gzip
instead of ~95KB. Consumers must update imports for symbols that moved; the
adapter packages have already been migrated internally. 0.x minor is the
breaking-change channel here.
