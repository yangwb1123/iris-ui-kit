---
'@iris-ui-kit/svelte': patch
'@iris-ui-kit/plugin-calendar': patch
---

Trim published runtime without changing the API.

- Svelte: the build now strips comments from `dist` `.svelte`/`.js` files
  (keeping `svelte-ignore`, `@__PURE__`, license and sourceMappingURL
  directives). Published payload drops from 307.6KB to 271.4KB gzip.
- plugin-calendar: the Solid entry reuses the built `./core` entry instead of
  inlining a second copy of the calendar core, dropping 16KB → 10KB raw.
